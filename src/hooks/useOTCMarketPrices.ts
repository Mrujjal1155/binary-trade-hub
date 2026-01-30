import { useEffect, useRef, useCallback } from 'react';
import { useOTCSettings, OTCSettings } from './useOTCSettings';

interface OTCMarketPriceConfig {
  markets: Array<{
    symbol: string;
    current_price: number;
  }>;
  onPriceUpdate: (update: { symbol: string; price: number }) => void;
  enabled: boolean;
}

// Volatility settings (percentage change per tick)
const VOLATILITY_SETTINGS: Record<string, { min: number; max: number }> = {
  low: { min: -0.003, max: 0.003 },     // ±0.003% per tick
  medium: { min: -0.008, max: 0.008 },  // ±0.008% per tick
  high: { min: -0.015, max: 0.015 },    // ±0.015% per tick
};

export function useOTCMarketPrices({ markets, onPriceUpdate, enabled }: OTCMarketPriceConfig) {
  const pricesRef = useRef<Map<string, number>>(new Map());
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Get OTC settings
  const { data: settings } = useOTCSettings();
  
  // Initialize prices
  useEffect(() => {
    markets.forEach(m => {
      if (!pricesRef.current.has(m.symbol)) {
        pricesRef.current.set(m.symbol, m.current_price);
      }
    });
  }, [markets]);
  
  // Generate price tick with random walk
  const generateTick = useCallback((currentPrice: number, settings?: OTCSettings) => {
    const volatility = settings?.volatility_level || 'medium';
    const maxMovement = settings?.max_candle_movement || 0.15;
    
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
    // Only disable if settings explicitly says is_enabled = false
    // If settings not loaded yet, assume enabled (default is true)
    const isOTCEnabled = settings?.is_enabled ?? true;
    
    if (!enabled || markets.length === 0 || !isOTCEnabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    
    // Update prices every 200ms for smooth chart updates
    intervalRef.current = setInterval(() => {
      markets.forEach(market => {
        const currentPrice = pricesRef.current.get(market.symbol) || market.current_price;
        const newPrice = generateTick(currentPrice, settings);
        
        pricesRef.current.set(market.symbol, newPrice);
        onPriceUpdate({ symbol: market.symbol, price: newPrice });
      });
    }, 200);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, markets, settings, onPriceUpdate, generateTick]);
  
  // Reset prices when settings change
  useEffect(() => {
    // Reset to base prices when volatility changes
    markets.forEach(m => {
      pricesRef.current.set(m.symbol, m.current_price);
    });
  }, [settings?.volatility_level, markets]);
}

// Helper to check if a symbol is OTC
export function isOTCSymbol(symbol: string): boolean {
  return symbol.startsWith('OTC-');
}
