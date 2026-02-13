import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface UseBinanceKlinesOptions {
  symbol: string; // e.g., 'BTC/USDT'
  interval: string; // e.g., '1m', '5m', '15m'
  enabled?: boolean;
}

// Map our symbols to Binance format
const toBinanceSymbol = (symbol: string): string | null => {
  const cleaned = symbol.replace('/', '').toUpperCase();
  const validSymbols = [
    'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT',
    'ADAUSDT', 'DOGEUSDT', 'DOTUSDT', 'MATICUSDT', 'LTCUSDT',
    'AVAXUSDT', 'LINKUSDT'
  ];
  return validSymbols.includes(cleaned) ? cleaned : null;
};

// Map timeframe seconds to Binance interval
const toBinanceInterval = (seconds: number): string => {
  const mapping: Record<number, string> = {
    60: '1m',
    300: '5m',
    900: '15m',
    3600: '1h',
  };
  return mapping[seconds] || '1m';
};

// Check if timeframe is supported by Binance
const isRealTimeframeSupported = (seconds: number): boolean => {
  return [60, 300, 900, 3600].includes(seconds);
};

export const useBinanceKlines = ({
  symbol,
  interval,
  enabled = true,
}: UseBinanceKlinesOptions) => {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRealData, setIsRealData] = useState(false);
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const binanceSymbol = toBinanceSymbol(symbol);

  // Fetch historical klines via edge function proxy
  const fetchHistoricalKlines = useCallback(async () => {
    if (!binanceSymbol || !enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('binance-proxy', {
        body: { endpoint: 'klines', symbol: binanceSymbol, interval, limit: 1000 },
      });

      if (fnError) {
        throw new Error(`Failed to fetch klines: ${fnError.message}`);
      }

      // Handle case where data might be a string (needs parsing)
      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;

      const historicalCandles: Candle[] = parsedData.map((kline: (string | number)[]) => ({
        time: Number(kline[0]),
        open: parseFloat(kline[1] as string),
        high: parseFloat(kline[2] as string),
        low: parseFloat(kline[3] as string),
        close: parseFloat(kline[4] as string),
        volume: parseFloat(kline[5] as string),
      }));

      setCandles(historicalCandles.slice(0, -1));
      setCurrentCandle(historicalCandles[historicalCandles.length - 1]);
      setIsRealData(true);
      setIsLoading(false);
    } catch (err) {
      console.error('Error fetching historical klines:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
      setIsRealData(false);
      setIsLoading(false);
    }
  }, [binanceSymbol, interval, enabled]);

  // Connect to WebSocket for live kline updates
  const connectWebSocket = useCallback(() => {
    if (!binanceSymbol || !enabled) return;

    const wsUrl = `wss://stream.binance.com:9443/ws/${binanceSymbol.toLowerCase()}@kline_${interval}`;

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log(`Kline WebSocket connected for ${symbol} @ ${interval}`);
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.k) {
            const kline = data.k;
            const newCandle: Candle = {
              time: kline.t, // Kline start time
              open: parseFloat(kline.o),
              high: parseFloat(kline.h),
              low: parseFloat(kline.l),
              close: parseFloat(kline.c),
              volume: parseFloat(kline.v),
            };

            if (kline.x) {
              // Kline is closed, add to candles array
              setCandles(prev => {
                const updated = [...prev, newCandle];
                return updated.slice(-999); // Keep up to 999 candles
              });
              // Start new current candle
              setCurrentCandle({
                time: Date.now(),
                open: newCandle.close,
                high: newCandle.close,
                low: newCandle.close,
                close: newCandle.close,
              });
            } else {
              // Kline is still forming, update current candle
              setCurrentCandle(newCandle);
            }
          }
        } catch (err) {
          console.error('Error parsing kline message:', err);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('Kline WebSocket error:', error);
      };

      wsRef.current.onclose = () => {
        console.log('Kline WebSocket disconnected');
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };
    } catch (err) {
      console.error('Failed to create WebSocket:', err);
    }
  }, [binanceSymbol, interval, symbol, enabled]);

  // Disconnect WebSocket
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

  // Initialize and manage connections
  useEffect(() => {
    if (!enabled || !binanceSymbol) {
      setIsRealData(false);
      return;
    }

    // Fetch historical data first
    fetchHistoricalKlines();

    // Then connect to WebSocket for live updates
    connectWebSocket();

    return () => {
      disconnect();
    };
  }, [binanceSymbol, interval, enabled, fetchHistoricalKlines, connectWebSocket, disconnect]);

  return {
    candles,
    currentCandle,
    isLoading,
    error,
    isRealData,
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
    refetch: fetchHistoricalKlines,
  };
};

// Export helper for checking if symbol supports real data
export const supportsRealKlines = (symbol: string): boolean => {
  return toBinanceSymbol(symbol) !== null;
};

export const supportsRealTimeframe = isRealTimeframeSupported;
export { toBinanceInterval };
