import { useEffect, useRef, useCallback, useState } from 'react';

interface ForexPriceUpdate {
  symbol: string;
  price: number;
  timestamp: number;
}

interface UseForexRatesOptions {
  symbols: string[];
  onPriceUpdate: (update: ForexPriceUpdate) => void;
  enabled?: boolean;
  pollInterval?: number; // in milliseconds
}

// Base prices for forex pairs (approximate real-world values)
const BASE_FOREX_PRICES: Record<string, number> = {
  'EUR/USD': 1.0850,
  'GBP/USD': 1.2650,
  'USD/JPY': 149.50,
  'USD/CHF': 0.8850,
  'AUD/USD': 0.6550,
  'USD/CAD': 1.3550,
  'NZD/USD': 0.6050,
  'EUR/GBP': 0.8580,
  'EUR/JPY': 162.20,
  'GBP/JPY': 189.10,
};

// Map our symbols to ExchangeRate-API format
const parseForexSymbol = (symbol: string): { from: string; to: string } | null => {
  const parts = symbol.split('/');
  if (parts.length !== 2) return null;
  return { from: parts[0], to: parts[1] };
};

// Calculate forex price from exchange rates
const calculateForexPrice = (
  symbol: string,
  rates: Record<string, number>,
  baseCurrency: string
): number | null => {
  const parsed = parseForexSymbol(symbol);
  if (!parsed) return null;

  const { from, to } = parsed;

  // If base currency is USD
  if (baseCurrency === 'USD') {
    if (from === 'USD') {
      // USD/XXX - direct rate
      return rates[to] || null;
    } else if (to === 'USD') {
      // XXX/USD - inverse rate
      return rates[from] ? 1 / rates[from] : null;
    } else {
      // Cross rate (e.g., EUR/GBP = EUR/USD / GBP/USD)
      const fromRate = rates[from];
      const toRate = rates[to];
      if (fromRate && toRate) {
        return toRate / fromRate;
      }
    }
  }

  return null;
};

export const useForexRates = ({
  symbols,
  onPriceUpdate,
  enabled = true,
  pollInterval = 30000, // Poll every 30 seconds (free API has rate limits)
}: UseForexRatesOptions) => {
  // CRITICAL: All hooks must be called unconditionally and in the same order
  // Refs for mutable values that don't trigger re-renders
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const tickIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastRatesRef = useRef<Record<string, number>>({});
  const isFirstFetch = useRef(true);
  const onPriceUpdateRef = useRef(onPriceUpdate);
  
  // State hooks - always called in same order
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  // Memoize symbols to prevent unnecessary effect triggers
  // IMPORTANT: Use spread to create a copy before sorting to avoid mutating the original array
  const symbolsKey = [...symbols].sort().join(',');
  
  // Keep callback ref updated without triggering effects
  useEffect(() => {
    onPriceUpdateRef.current = onPriceUpdate;
  }, [onPriceUpdate]);

  // Fetch rates from ExchangeRate-API (free, no key required)
  const fetchRates = useCallback(async () => {
    if (!enabled || symbols.length === 0) return;

    try {
      // Use the free open-access endpoint
      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.result !== 'success' || !data.rates) {
        throw new Error('Invalid API response');
      }

      const rates = data.rates as Record<string, number>;
      lastRatesRef.current = rates;
      setLastUpdate(new Date());
      setError(null);
      setIsLoading(false);

      // Calculate and emit price updates for each forex symbol
      symbols.forEach(symbol => {
        const price = calculateForexPrice(symbol, rates, 'USD');
        
        if (price !== null) {
          // Add small random variation for more realistic price movement
          // (since free API only updates once per day)
          const variation = isFirstFetch.current ? 0 : (Math.random() - 0.5) * 0.0002;
          const adjustedPrice = price * (1 + variation);
          
          onPriceUpdateRef.current({
            symbol,
            price: adjustedPrice,
            timestamp: Date.now(),
          });
        }
      });

      isFirstFetch.current = false;
    } catch (err) {
      console.error('Error fetching forex rates:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch rates');
      setIsLoading(false);
      
      // Fallback: Use base prices with simulation if API fails
      symbols.forEach(symbol => {
        const basePrice = BASE_FOREX_PRICES[symbol];
        if (basePrice) {
          const variation = (Math.random() - 0.5) * 0.0005;
          onPriceUpdateRef.current({
            symbol,
            price: basePrice * (1 + variation),
            timestamp: Date.now(),
          });
        }
      });
    }
  }, [symbolsKey, enabled]);

  // Simulate price ticks between API polls for more realistic updates
  const simulateTicks = useCallback(() => {
    if (!enabled || symbols.length === 0) return;

    symbols.forEach(symbol => {
      const rates = lastRatesRef.current;
      let basePrice = calculateForexPrice(symbol, rates, 'USD');
      
      if (!basePrice) {
        basePrice = BASE_FOREX_PRICES[symbol];
      }
      
      if (basePrice) {
        // Small random tick (forex typically moves in small increments)
        const tick = (Math.random() - 0.5) * 0.0001;
        onPriceUpdateRef.current({
          symbol,
          price: basePrice * (1 + tick),
          timestamp: Date.now(),
        });
      }
    });
  }, [symbolsKey, enabled]);

  // Initial fetch and setup polling
  useEffect(() => {
    // Cleanup function defined first
    const cleanup = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    };

    if (!enabled || symbols.length === 0) {
      cleanup();
      return;
    }

    // Defer initial fetch to avoid state updates during React render cycle
    const initialTimeout = setTimeout(fetchRates, 800);

    // Set up polling for API updates
    intervalRef.current = setInterval(fetchRates, pollInterval);

    // Set up faster tick simulation (every 1 second) for smoother price movement
    // Also defer to avoid "Should have a queue" error
    const tickTimeout = setTimeout(() => {
      tickIntervalRef.current = setInterval(simulateTicks, 1000);
    }, 1200);

    return () => {
      clearTimeout(initialTimeout);
      clearTimeout(tickTimeout);
      cleanup();
    };
  }, [fetchRates, simulateTicks, pollInterval, enabled, symbolsKey]);

  return {
    isLoading,
    error,
    lastUpdate,
    refetch: fetchRates,
  };
};

// Export helper to check if symbol is a forex pair
export const isForexSymbol = (symbol: string): boolean => {
  const forexPairs = Object.keys(BASE_FOREX_PRICES);
  return forexPairs.includes(symbol);
};

// Export supported forex pairs
export const SUPPORTED_FOREX_PAIRS = Object.keys(BASE_FOREX_PRICES);
