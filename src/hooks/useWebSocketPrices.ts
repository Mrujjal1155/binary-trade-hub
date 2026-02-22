import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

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
    'BTC/USDT': 'BTCUSDT',
    'ETH/USDT': 'ETHUSDT',
    'BNB/USDT': 'BNBUSDT',
    'SOL/USDT': 'SOLUSDT',
    'XRP/USDT': 'XRPUSDT',
    'ADA/USDT': 'ADAUSDT',
    'DOGE/USDT': 'DOGEUSDT',
    'DOT/USDT': 'DOTUSDT',
    'MATIC/USDT': 'MATICUSDT',
    'LTC/USDT': 'LTCUSDT',
    'AVAX/USDT': 'AVAXUSDT',
    'LINK/USDT': 'LINKUSDT',
  };
  return mapping[symbol] || null;
};

export const useWebSocketPrices = ({
  symbols,
  onPriceUpdate,
  enabled = true,
}: UseWebSocketPricesOptions) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const onPriceUpdateRef = useRef(onPriceUpdate);
  const isConnectedRef = useRef(false);
  const failCountRef = useRef(0);
  const maxFailures = 3;

  useEffect(() => {
    onPriceUpdateRef.current = onPriceUpdate;
  }, [onPriceUpdate]);

  const symbolsKey = [...symbols].sort().join(',');

  const fetchPrices = useCallback(async () => {
    if (!enabled || symbols.length === 0) return;
    if (failCountRef.current >= maxFailures) return; // Stop after persistent failures

    const symbolPairs = symbols
      .map(s => ({ our: s, binance: toBinanceSymbol(s) }))
      .filter((p): p is { our: string; binance: string } => p.binance !== null);

    if (symbolPairs.length === 0) return;

    try {
      // Test with first symbol only to check availability
      const testPair = symbolPairs[0];
      const { data, error } = await supabase.functions.invoke('binance-proxy', {
        body: { endpoint: 'ticker/price', symbol: testPair.binance },
      });

      if (error) {
        failCountRef.current++;
        if (failCountRef.current >= maxFailures) {
          console.log('[PricePolling] Binance API unavailable, stopping polling. Using OTC/simulated fallback.');
          disconnect();
        }
        return;
      }

      const parsed = typeof data === 'string' ? JSON.parse(data) : data;
      
      // Check for geo-restriction or error from proxy
      if (parsed?.error || parsed?.geo_restricted) {
        if (parsed?.geo_restricted) {
          console.log('[PricePolling] Binance geo-restricted, permanently stopping polling.');
          failCountRef.current = maxFailures;
          disconnect();
          return;
        }
        failCountRef.current++;
        return;
      }

      // Check if response has valid data
      if (!parsed?.price) {
        failCountRef.current++;
        return;
      }

      // Reset fail count on success
      failCountRef.current = 0;

      // First symbol succeeded, fetch rest
      onPriceUpdateRef.current({
        symbol: testPair.our,
        price: parseFloat(parsed.price),
        timestamp: Date.now(),
      });

      // Fetch remaining symbols
      if (symbolPairs.length > 1) {
        const remaining = symbolPairs.slice(1);
        const results = await Promise.allSettled(
          remaining.map(async (pair) => {
            const { data: d } = await supabase.functions.invoke('binance-proxy', {
              body: { endpoint: 'ticker/price', symbol: pair.binance },
            });
            const p = typeof d === 'string' ? JSON.parse(d) : d;
            return { ourSymbol: pair.our, price: parseFloat(p.price) };
          })
        );

        for (const result of results) {
          if (result.status === 'fulfilled' && !isNaN(result.value.price)) {
            onPriceUpdateRef.current({
              symbol: result.value.ourSymbol,
              price: result.value.price,
              timestamp: Date.now(),
            });
          }
        }
      }

      isConnectedRef.current = true;
    } catch (err) {
      failCountRef.current++;
      if (failCountRef.current >= maxFailures) {
        console.log('[PricePolling] Binance API unavailable, stopping polling.');
        disconnect();
      }
    }
  }, [symbolsKey, enabled]);

  const disconnect = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    isConnectedRef.current = false;
  }, []);

  const connect = useCallback(() => {
    disconnect();
    if (!enabled || symbols.length === 0) return;
    failCountRef.current = 0;

    // Defer initial fetch to avoid React queue errors during render
    const timer = setTimeout(fetchPrices, 0);
    intervalRef.current = setInterval(fetchPrices, 5000);
    // Store timer for cleanup
    return () => clearTimeout(timer);
  }, [fetchPrices, disconnect, enabled, symbolsKey]);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return {
    isConnected: isConnectedRef.current,
    reconnect: connect,
    disconnect,
  };
};
