import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface UseBinanceKlinesOptions {
  symbol: string;
  interval: string;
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

const POLL_INTERVAL_MS = 15000; // 15s base poll interval (cost-optimized)
const MAX_CONSECUTIVE_FAILURES = 3;
const geoRestrictedNotified = new Set<string>(); // track per-symbol to avoid duplicate toasts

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
  const [binanceAvailable, setBinanceAvailable] = useState(true);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const failCountRef = useRef(0);
  const lastPollRef = useRef(0);
  const binanceSymbol = toBinanceSymbol(symbol);

  // Fetch historical klines via edge function proxy
  const fetchHistoricalKlines = useCallback(async () => {
    if (!binanceSymbol || !enabled || !binanceAvailable) return;

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('binance-proxy', {
        body: { endpoint: 'klines', symbol: binanceSymbol, interval, limit: 1000 },
      });

      if (fnError) {
        throw new Error(`Failed to fetch klines: ${fnError.message}`);
      }

      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;

      // Check for error response from proxy (e.g. geo-restriction)
      if (parsedData?.error) {
        if (parsedData.geo_restricted) {
          console.warn('[BinanceKlines] Binance geo-restricted, permanently falling back to OTC engine.');
          setBinanceAvailable(false);
          setIsRealData(false);
          setIsLoading(false);
          if (binanceSymbol && !geoRestrictedNotified.has(binanceSymbol)) {
            geoRestrictedNotified.add(binanceSymbol);
            toast.info('Switched to simulated trading data', {
              description: 'Live market data is unavailable in your region. Using OTC engine instead.',
              duration: 6000,
            });
          }
          return;
        }
        throw new Error(parsedData.error);
      }

      if (!Array.isArray(parsedData) || parsedData.length === 0) {
        throw new Error('Invalid klines data received');
      }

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
      failCountRef.current = 0;
    } catch (err) {
      console.warn('[BinanceKlines] Binance API unavailable, falling back to OTC engine.');
      failCountRef.current++;
      if (failCountRef.current >= MAX_CONSECUTIVE_FAILURES) {
        setBinanceAvailable(false);
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
      setIsRealData(false);
      setIsLoading(false);
    }
  }, [binanceSymbol, interval, enabled, binanceAvailable]);

  // Poll for latest kline data with throttle
  const pollLatestKline = useCallback(async () => {
    if (!binanceSymbol || !enabled || !binanceAvailable) return;

    // Throttle: skip if last poll was too recent
    const now = Date.now();
    if (now - lastPollRef.current < 3000) return;
    lastPollRef.current = now;

    try {
      const { data, error: fnError } = await supabase.functions.invoke('binance-proxy', {
        body: { endpoint: 'klines', symbol: binanceSymbol, interval, limit: 2 },
      });

      if (fnError) {
        failCountRef.current++;
        if (failCountRef.current >= MAX_CONSECUTIVE_FAILURES) {
          console.log('[BinanceKlines] Persistent failures, disabling Binance polling.');
          setBinanceAvailable(false);
          disconnect();
        }
        return;
      }

      const parsedData = typeof data === 'string' ? JSON.parse(data) : data;

      // Check for error response from proxy
      if (parsedData?.error) {
        if (parsedData.geo_restricted) {
          setBinanceAvailable(false);
          disconnect();
          if (binanceSymbol && !geoRestrictedNotified.has(binanceSymbol)) {
            geoRestrictedNotified.add(binanceSymbol);
            toast.info('Switched to simulated trading data', {
              description: 'Live market data is unavailable in your region. Using OTC engine instead.',
              duration: 6000,
            });
          }
          return;
        }
        failCountRef.current++;
        if (failCountRef.current >= MAX_CONSECUTIVE_FAILURES) {
          setBinanceAvailable(false);
          disconnect();
        }
        return;
      }

      if (!Array.isArray(parsedData) || parsedData.length === 0) {
        failCountRef.current++;
        return;
      }

      failCountRef.current = 0;

      const latestKline = parsedData[parsedData.length - 1];
      const newCandle: Candle = {
        time: Number(latestKline[0]),
        open: parseFloat(latestKline[1] as string),
        high: parseFloat(latestKline[2] as string),
        low: parseFloat(latestKline[3] as string),
        close: parseFloat(latestKline[4] as string),
        volume: parseFloat(latestKline[5] as string),
      };

      if (currentCandle && newCandle.time === currentCandle.time) {
        setCurrentCandle(newCandle);
      } else if (currentCandle && newCandle.time > currentCandle.time) {
        setCandles(prev => {
          const updated = [...prev, currentCandle];
          return updated.slice(-999);
        });
        setCurrentCandle(newCandle);
      }

      if (parsedData.length >= 2) {
        const completedKline = parsedData[0];
        const completedCandle: Candle = {
          time: Number(completedKline[0]),
          open: parseFloat(completedKline[1] as string),
          high: parseFloat(completedKline[2] as string),
          low: parseFloat(completedKline[3] as string),
          close: parseFloat(completedKline[4] as string),
          volume: parseFloat(completedKline[5] as string),
        };

        setCandles(prev => {
          if (prev.length > 0 && prev[prev.length - 1].time === completedCandle.time) {
            return [...prev.slice(0, -1), completedCandle];
          }
          return prev;
        });
      }
    } catch {
      failCountRef.current++;
      if (failCountRef.current >= MAX_CONSECUTIVE_FAILURES) {
        setBinanceAvailable(false);
        disconnect();
      }
    }
  }, [binanceSymbol, interval, enabled, currentCandle, binanceAvailable]);

  const disconnect = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  // Reset availability on symbol/interval change
  useEffect(() => {
    setBinanceAvailable(true);
    failCountRef.current = 0;
  }, [binanceSymbol, interval]);

  useEffect(() => {
    if (!enabled || !binanceSymbol || !binanceAvailable) {
      setIsRealData(false);
      return;
    }

    fetchHistoricalKlines();

    // Poll every 5 seconds for live updates (reduced from 3s)
    pollIntervalRef.current = setInterval(pollLatestKline, POLL_INTERVAL_MS);

    return () => disconnect();
  }, [binanceSymbol, interval, enabled, binanceAvailable, fetchHistoricalKlines, disconnect]);

  // Update poll callback ref
  useEffect(() => {
    if (!pollIntervalRef.current || !enabled || !binanceSymbol || !binanceAvailable) return;
    
    clearInterval(pollIntervalRef.current);
    pollIntervalRef.current = setInterval(pollLatestKline, POLL_INTERVAL_MS);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [pollLatestKline, enabled, binanceSymbol, binanceAvailable]);

  return {
    candles,
    currentCandle,
    isLoading,
    error,
    isRealData,
    isConnected: isRealData && binanceAvailable,
    refetch: fetchHistoricalKlines,
  };
};

export const supportsRealKlines = (symbol: string): boolean => {
  return toBinanceSymbol(symbol) !== null;
};

export const supportsRealTimeframe = isRealTimeframeSupported;
export { toBinanceInterval };
