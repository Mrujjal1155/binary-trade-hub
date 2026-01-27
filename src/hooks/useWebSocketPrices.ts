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
  const maxReconnectAttempts = 5;

  const connect = useCallback(() => {
    if (!enabled || symbols.length === 0) return;

    // Get crypto symbols that can be connected to Binance
    const binanceSymbols = symbols
      .map(s => toBinanceSymbol(s))
      .filter((s): s is string => s !== null);

    if (binanceSymbols.length === 0) return;

    // Create combined stream URL
    const streams = binanceSymbols.map(s => `${s}@trade`).join('/');
    const wsUrl = `wss://stream.binance.com:9443/stream?streams=${streams}`;

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('WebSocket connected to Binance');
        reconnectAttemptsRef.current = 0;
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.data && data.data.s && data.data.p) {
            const binanceSymbol = data.data.s.toLowerCase();
            const ourSymbol = fromBinanceSymbol(binanceSymbol);
            
            if (ourSymbol) {
              onPriceUpdate({
                symbol: ourSymbol,
                price: parseFloat(data.data.p),
                timestamp: data.data.T || Date.now(),
              });
            }
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      wsRef.current.onclose = () => {
        console.log('WebSocket disconnected');
        
        // Attempt to reconnect
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current += 1;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts})...`);
            connect();
          }, delay);
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
    }
  }, [symbols, onPriceUpdate, enabled]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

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
