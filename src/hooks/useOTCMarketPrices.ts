import { useEffect, useRef, useCallback, useMemo } from 'react';
import { OTCSettings } from './useOTCSettings';

interface OTCMarketPriceConfig {
  markets: Array<{
    symbol: string;
    current_price: number;
  }>;
  onPriceUpdate: (update: { symbol: string; price: number }) => void;
  enabled: boolean;
  settings?: OTCSettings | null; // Settings passed from parent to avoid hook order issues
}

// Volatility settings (percentage change per tick)
const VOLATILITY_SETTINGS: Record<string, { min: number; max: number }> = {
  low: { min: -0.003, max: 0.003 },     // ±0.003% per tick
  medium: { min: -0.008, max: 0.008 },  // ±0.008% per tick
  high: { min: -0.015, max: 0.015 },    // ±0.015% per tick
};

export function useOTCMarketPrices({ markets, onPriceUpdate, enabled, settings }: OTCMarketPriceConfig) {
  // CRITICAL: All refs must be declared first, unconditionally, in the same order every render
  const pricesRef = useRef<Map<string, number>>(new Map());
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const onPriceUpdateRef = useRef(onPriceUpdate);
  const marketsRef = useRef(markets);
  const settingsRef = useRef(settings);
  
  // Memoize markets key to prevent unnecessary effect triggers
  const marketsKey = useMemo(() => 
    [...markets].map(m => m.symbol).sort().join(','),
    [markets]
  );
  
  // Keep refs updated without triggering effects
  useEffect(() => {
    onPriceUpdateRef.current = onPriceUpdate;
  }, [onPriceUpdate]);
  
  useEffect(() => {
    marketsRef.current = markets;
  }, [markets]);
  
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  
  // Initialize prices
  useEffect(() => {
    markets.forEach(m => {
      if (!pricesRef.current.has(m.symbol)) {
        pricesRef.current.set(m.symbol, m.current_price);
      }
    });
  }, [marketsKey]);
  
  // Generate price tick with random walk
  const generateTick = useCallback((currentPrice: number) => {
    const currentSettings = settingsRef.current;
    const volatility = currentSettings?.volatility_level || 'medium';
    const maxMovement = currentSettings?.max_candle_movement || 0.15;
    
    const volSettings = VOLATILITY_SETTINGS[volatility] || VOLATILITY_SETTINGS.medium;
    
    // Clamp movement
    const effectiveMin = Math.max(volSettings.min, -maxMovement / 100);
    const effectiveMax = Math.min(volSettings.max, maxMovement / 100);
    
    // Random percentage change
    const percentChange = effectiveMin + Math.random() * (effectiveMax - effectiveMin);
    
    return currentPrice * (1 + percentChange);
  }, []);
  
  // Price update loop
  useEffect(() => {
    // Cleanup function defined first
    const cleanup = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    
    // Only disable if settings explicitly says is_enabled = false
    // If settings not loaded yet, assume enabled (default is true)
    const isOTCEnabled = settings?.is_enabled ?? true;
    
    if (!enabled || markets.length === 0 || !isOTCEnabled) {
      cleanup();
      return;
    }
    
    // Update prices every 200ms for smooth chart updates
    intervalRef.current = setInterval(() => {
      const currentMarkets = marketsRef.current;
      currentMarkets.forEach(market => {
        const currentPrice = pricesRef.current.get(market.symbol) || market.current_price;
        const newPrice = generateTick(currentPrice);
        
        pricesRef.current.set(market.symbol, newPrice);
        onPriceUpdateRef.current({ symbol: market.symbol, price: newPrice });
      });
    }, 200);
    
    return cleanup;
  }, [enabled, marketsKey, settings?.is_enabled, generateTick]);
  
  // Reset prices when settings change
  useEffect(() => {
    // Reset to base prices when volatility changes
    const currentMarkets = marketsRef.current;
    currentMarkets.forEach(m => {
      pricesRef.current.set(m.symbol, m.current_price);
    });
  }, [settings?.volatility_level]);
}

// Known OTC-only symbols that don't follow the OTC- prefix convention
const KNOWN_OTC_SYMBOLS = ['BTACUSDT'];

// Helper to check if a symbol is OTC
export function isOTCSymbol(symbol: string): boolean {
  return symbol.startsWith('OTC-') || symbol.endsWith('-OTC') || symbol.endsWith('_OTC') || KNOWN_OTC_SYMBOLS.includes(symbol);
}
