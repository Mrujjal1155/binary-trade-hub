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

const fromBinanceSymbol = (binance: string): string | null => {
  const mapping: Record<string, string> = {
    'BTCUSDT': 'BTC/USDT',
    'ETHUSDT': 'ETH/USDT',
    'BNBUSDT': 'BNB/USDT',
    'SOLUSDT': 'SOL/USDT',
    'XRPUSDT': 'XRP/USDT',
    'ADAUSDT': 'ADA/USDT',
    'DOGEUSDT': 'DOGE/USDT',
    'DOTUSDT': 'DOT/USDT',
    'MATICUSDT': 'MATIC/USDT',
    'LTCUSDT': 'LTC/USDT',
    'AVAXUSDT': 'AVAX/USDT',
    'LINKUSDT': 'LINK/USDT',
  };
  return mapping[binance] || null;
};

// Polling interval: 10s when active, stops when tab hidden
const POLL_INTERVAL_MS = 10000;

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
  const isVisibleRef = useRef(!document.hidden);

  useEffect(() => {
    onPriceUpdateRef.current = onPriceUpdate;
  }, [onPriceUpdate]);

  const symbolsKey = [...symbols].sort().join(',');

  const fetchPrices = useCallback(async () => {
    if (!enabled || symbols.length === 0) return;
    if (failCountRef.current >= maxFailures) return;
    // Skip if tab is hidden
    if (document.hidden) return;

    const binanceSymbols = symbols
      .map(s => toBinanceSymbol(s))
      .filter((b): b is string => b !== null);

    if (binanceSymbols.length === 0) return;

    try {
      // Single batched call for ALL symbols
      const { data, error } = await supabase.functions.invoke('binance-proxy', {
        body: { endpoint: 'ticker/price', symbols: binanceSymbols.join(',') },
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

      // Check for geo-restriction or error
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

      // Batch response is an array: [{symbol: "BTCUSDT", price: "..."}, ...]
      const priceArray = Array.isArray(parsed) ? parsed : [parsed];

      if (priceArray.length === 0 || !priceArray[0]?.price) {
        failCountRef.current++;
        return;
      }

      // Reset fail count on success
      failCountRef.current = 0;

      for (const item of priceArray) {
        const ourSymbol = fromBinanceSymbol(item.symbol);
        const price = parseFloat(item.price);
        if (ourSymbol && !isNaN(price)) {
          onPriceUpdateRef.current({
            symbol: ourSymbol,
            price,
            timestamp: Date.now(),
          });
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

    const timer = setTimeout(fetchPrices, 0);
    intervalRef.current = setInterval(fetchPrices, POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [fetchPrices, disconnect, enabled, symbolsKey]);

  // Visibility change: pause/resume polling
  useEffect(() => {
    const handleVisibility = () => {
      isVisibleRef.current = !document.hidden;
      if (document.hidden) {
        // Pause polling when tab is hidden
        disconnect();
      } else {
        // Resume polling when tab becomes visible
        if (enabled && symbols.length > 0 && failCountRef.current < maxFailures) {
          connect();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [connect, disconnect, enabled, symbolsKey]);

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
