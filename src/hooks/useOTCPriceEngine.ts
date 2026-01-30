import { useState, useEffect, useRef, useCallback } from 'react';

export interface OTCCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export type VolatilityLevel = 'low' | 'medium' | 'high';

interface OTCPriceEngineConfig {
  initialPrice: number;
  volatilityLevel: VolatilityLevel;
  maxCandleMovement: number;
  timeframe: number; // in seconds (5, 15, 30, 60)
  enabled: boolean;
}

interface OTCPriceEngineReturn {
  candles: OTCCandle[];
  currentPrice: number;
  currentCandle: OTCCandle | null;
  isRunning: boolean;
}

// Volatility settings (percentage change per candle)
const VOLATILITY_SETTINGS: Record<VolatilityLevel, { min: number; max: number }> = {
  low: { min: -0.05, max: 0.05 },     // ±0.05%
  medium: { min: -0.15, max: 0.15 },   // ±0.15%
  high: { min: -0.30, max: 0.30 },     // ±0.30%
};

// Generate random walk price movement
const generateRandomWalk = (
  currentPrice: number,
  volatility: VolatilityLevel,
  maxMovement: number
): number => {
  const settings = VOLATILITY_SETTINGS[volatility];
  
  // Clamp the movement to maxMovement
  const effectiveMin = Math.max(settings.min, -maxMovement);
  const effectiveMax = Math.min(settings.max, maxMovement);
  
  // Random percentage change
  const percentChange = effectiveMin + Math.random() * (effectiveMax - effectiveMin);
  
  // Apply change to price
  return currentPrice * (1 + percentChange / 100);
};

// Generate realistic OHLC candle with wicks
const generateOHLCCandle = (
  open: number,
  close: number,
  volatility: VolatilityLevel
): { high: number; low: number } => {
  const settings = VOLATILITY_SETTINGS[volatility];
  const range = Math.abs(close - open);
  
  // Generate realistic wicks (typically 20-50% of body range)
  const wickMultiplier = 0.2 + Math.random() * 0.3;
  const upperWick = Math.abs(range * wickMultiplier * Math.random());
  const lowerWick = Math.abs(range * wickMultiplier * Math.random());
  
  // Add some extra volatility for wicks
  const extraVolatility = Math.abs(settings.max / 100) * open * Math.random() * 0.5;
  
  const high = Math.max(open, close) + upperWick + extraVolatility;
  const low = Math.min(open, close) - lowerWick - extraVolatility;
  
  return { high, low };
};

export function useOTCPriceEngine(config: OTCPriceEngineConfig): OTCPriceEngineReturn {
  const { initialPrice, volatilityLevel, maxCandleMovement, timeframe, enabled } = config;
  
  const [candles, setCandles] = useState<OTCCandle[]>([]);
  const [currentPrice, setCurrentPrice] = useState(initialPrice);
  const [currentCandle, setCurrentCandle] = useState<OTCCandle | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  
  const priceRef = useRef(initialPrice);
  const candleStartTimeRef = useRef<number>(0);
  const candleOpenRef = useRef<number>(initialPrice);
  const tickIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const candleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Initialize with historical candles
  const initializeCandles = useCallback(() => {
    const now = Date.now();
    const candleTimeMs = timeframe * 1000;
    const historicalCandles: OTCCandle[] = [];
    let price = initialPrice;
    
    // Generate 100 historical candles
    for (let i = 99; i >= 0; i--) {
      const candleTime = now - (i * candleTimeMs);
      const open = price;
      const close = generateRandomWalk(open, volatilityLevel, maxCandleMovement);
      const { high, low } = generateOHLCCandle(open, close, volatilityLevel);
      
      historicalCandles.push({
        time: candleTime,
        open,
        high,
        low,
        close,
      });
      
      price = close;
    }
    
    setCandles(historicalCandles);
    priceRef.current = price;
    setCurrentPrice(price);
    candleOpenRef.current = price;
    candleStartTimeRef.current = now;
    
    // Initialize current forming candle
    setCurrentCandle({
      time: now,
      open: price,
      high: price,
      low: price,
      close: price,
    });
  }, [initialPrice, volatilityLevel, maxCandleMovement, timeframe]);
  
  // Tick update - smaller price movements within a candle
  const tick = useCallback(() => {
    if (!enabled) return;
    
    const now = Date.now();
    const candleTimeMs = timeframe * 1000;
    const elapsedInCandle = now - candleStartTimeRef.current;
    
    // Check if we need to close current candle and start new one
    if (elapsedInCandle >= candleTimeMs) {
      // Close current candle
      const closedCandle: OTCCandle = {
        time: candleStartTimeRef.current,
        open: candleOpenRef.current,
        high: currentCandle?.high || priceRef.current,
        low: currentCandle?.low || priceRef.current,
        close: priceRef.current,
      };
      
      setCandles(prev => {
        const updated = [...prev, closedCandle];
        // Keep only last 200 candles
        return updated.slice(-200);
      });
      
      // Start new candle
      candleStartTimeRef.current = now;
      candleOpenRef.current = priceRef.current;
      
      setCurrentCandle({
        time: now,
        open: priceRef.current,
        high: priceRef.current,
        low: priceRef.current,
        close: priceRef.current,
      });
    } else {
      // Small tick movement within candle (micro-volatility)
      const microVolatility = VOLATILITY_SETTINGS[volatilityLevel].max / 10;
      const tickChange = (Math.random() - 0.5) * 2 * (microVolatility / 100);
      const newPrice = priceRef.current * (1 + tickChange);
      
      priceRef.current = newPrice;
      setCurrentPrice(newPrice);
      
      // Update current forming candle
      setCurrentCandle(prev => {
        if (!prev) return null;
        return {
          ...prev,
          high: Math.max(prev.high, newPrice),
          low: Math.min(prev.low, newPrice),
          close: newPrice,
        };
      });
    }
  }, [enabled, timeframe, volatilityLevel, currentCandle]);
  
  // Candle close - bigger movement at end of candle period
  const closeCandle = useCallback(() => {
    if (!enabled) return;
    
    // Generate final close price with proper volatility
    const closePrice = generateRandomWalk(priceRef.current, volatilityLevel, maxCandleMovement);
    priceRef.current = closePrice;
    setCurrentPrice(closePrice);
  }, [enabled, volatilityLevel, maxCandleMovement]);
  
  // Start/stop engine based on enabled state
  useEffect(() => {
    if (enabled && initialPrice > 0) {
      // Initialize candles
      initializeCandles();
      setIsRunning(true);
      
      // Tick every 100ms for smooth price updates
      tickIntervalRef.current = setInterval(tick, 100);
      
      // Apply candle close volatility based on timeframe
      // For short timeframes, close more frequently
      const closeInterval = Math.max(timeframe * 1000 * 0.8, 1000);
      candleIntervalRef.current = setInterval(closeCandle, closeInterval);
      
      return () => {
        if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
        if (candleIntervalRef.current) clearInterval(candleIntervalRef.current);
        setIsRunning(false);
      };
    } else {
      setIsRunning(false);
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      if (candleIntervalRef.current) clearInterval(candleIntervalRef.current);
    }
  }, [enabled, initialPrice, initializeCandles, tick, closeCandle, timeframe]);
  
  // Update engine when volatility or max movement changes
  useEffect(() => {
    // Re-initialize when config changes
    if (enabled && initialPrice > 0) {
      initializeCandles();
    }
  }, [volatilityLevel, maxCandleMovement]);
  
  return {
    candles,
    currentPrice,
    currentCandle,
    isRunning,
  };
}

export default useOTCPriceEngine;
