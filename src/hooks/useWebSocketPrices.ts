import { useEffect, useRef, useCallback } from 'react';

interface PriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
}

interface UseWebSocketPricesOptions {
  symbols: string[];
  onPriceUpdate: (update: PriceUpdate) => void;
  enabled?: boolean;
}

// Map our symbols to Binance format
const toBinanceSymbol = (symbol: string): string | null => {
  const mapping: Record<string, string> = {
    'BTC/USDT': 'btcusdt',
    'ETH/USDT': 'ethusdt',
    'BNB/USDT': 'bnbusdt',
    'SOL/USDT': 'solusdt',
    'XRP/USDT': 'xrpusdt',
    'ADA/USDT': 'adausdt',
    'DOGE/USDT': 'dogeusdt',
    'DOT/USDT': 'dotusdt',
    'MATIC/USDT': 'maticusdt',
    'LTC/USDT': 'ltcusdt',
    'AVAX/USDT': 'avaxusdt',
    'LINK/USDT': 'linkusdt',
  };
  return mapping[symbol] || null;
};

// Reverse mapping
const fromBinanceSymbol = (binanceSymbol: string): string | null => {
  const mapping: Record<string, string> = {
    'btcusdt': 'BTC/USDT',
    'ethusdt': 'ETH/USDT',
    'bnbusdt': 'BNB/USDT',
    'solusdt': 'SOL/USDT',
    'xrpusdt': 'XRP/USDT',
    'adausdt': 'ADA/USDT',
    'dogeusdt': 'DOGE/USDT',
    'dotusdt': 'DOT/USDT',
    'maticusdt': 'MATIC/USDT',
    'ltcusdt': 'LTC/USDT',
    'avaxusdt': 'AVAX/USDT',
    'linkusdt': 'LINK/USDT',
  };
  return mapping[binanceSymbol.toLowerCase()] || null;
};

export const useWebSocketPrices = ({
  symbols,
  onPriceUpdate,
  enabled = true,
}: UseWebSocketPricesOptions) => {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const isConnectingRef = useRef(false);
  const onPriceUpdateRef = useRef(onPriceUpdate);
  const maxReconnectAttempts = 5;
  
  // Keep callback ref updated without triggering reconnects
  useEffect(() => {
    onPriceUpdateRef.current = onPriceUpdate;
  }, [onPriceUpdate]);

  // Memoize symbols string to prevent unnecessary reconnects
  // IMPORTANT: Use spread to create a copy before sorting to avoid mutating the original array
  const symbolsKey = [...symbols].sort().join(',');

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.onclose = null; // Prevent reconnect on intentional close
      wsRef.current.close();
      wsRef.current = null;
    }
    isConnectingRef.current = false;
  }, []);

  const connect = useCallback(() => {
    // Prevent multiple simultaneous connections
    if (isConnectingRef.current || wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    if (!enabled || symbols.length === 0) return;

    // Get crypto symbols that can be connected to Binance
    const binanceSymbols = symbols
      .map(s => toBinanceSymbol(s))
      .filter((s): s is string => s !== null);

    if (binanceSymbols.length === 0) return;

    isConnectingRef.current = true;

    // Create combined stream URL
    const streams = binanceSymbols.map(s => `${s}@trade`).join('/');
    const wsUrl = `wss://stream.binance.com:9443/stream?streams=${streams}`;

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('WebSocket connected to Binance');
        reconnectAttemptsRef.current = 0;
        isConnectingRef.current = false;
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.data && data.data.s && data.data.p) {
            const binanceSymbol = data.data.s.toLowerCase();
            const ourSymbol = fromBinanceSymbol(binanceSymbol);
            
            if (ourSymbol) {
              onPriceUpdateRef.current({
                symbol: ourSymbol,
                price: parseFloat(data.data.p),
                timestamp: data.data.T || Date.now(),
              });
            }
          }
        } catch (error) {
          // Silent fail for parsing errors to reduce console noise
        }
      };

      wsRef.current.onerror = () => {
        // Errors are handled by onclose, no need to log here
        isConnectingRef.current = false;
      };

      wsRef.current.onclose = () => {
        isConnectingRef.current = false;
        
        // Attempt to reconnect with exponential backoff
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current += 1;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`WebSocket reconnecting (${reconnectAttemptsRef.current}/${maxReconnectAttempts})...`);
            connect();
          }, delay);
        } else {
          console.log('WebSocket max reconnect attempts reached, giving up');
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      isConnectingRef.current = false;
    }
  }, [symbolsKey, enabled]); // Only depend on symbolsKey, not the callback

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return {
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
    reconnect: connect,
    disconnect,
  };
};
