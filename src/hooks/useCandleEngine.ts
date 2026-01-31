import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useBinanceKlines, supportsRealKlines, supportsRealTimeframe, toBinanceInterval, Candle } from './useBinanceKlines';
import { isForexSymbol } from './useForexRates';
import { isOTCSymbol } from './useOTCMarketPrices';
import { useOTCSettings, MARKET_SPEED_CONFIGS, MarketSpeed } from './useOTCSettings';
import { otcPriceStore } from '@/stores/otcPriceStore';

export type { Candle };

export type TimeframeValue = 5 | 15 | 30 | 60 | 300 | 900;

export interface CandleEngineConfig {
  symbol: string;
  currentPrice: number;
  timeframe: TimeframeValue; // seconds
  enabled?: boolean;
}

export interface CandleEngineReturn {
  // Candle data
  candles: Candle[];
  currentCandle: Candle | null;
  
  // Countdown timer
  candleTimeRemaining: number; // seconds remaining in current candle
  candleProgress: number; // 0-100 percentage
  
  // Price tick info
  priceDirection: 'up' | 'down' | 'neutral';
  lastTickTime: number;
  
  // Status
  isLoading: boolean;
  isLiveData: boolean;
  dataSource: 'binance' | 'forex' | 'otc' | 'simulated';
  isConnected: boolean;
  marketSpeed: MarketSpeed;
  
  // Actions
  resetCandles: () => void;
}

// Volatility settings for OTC/simulated markets - increased for more visible movement
const VOLATILITY_SETTINGS = {
  low: { min: -0.06, max: 0.06 },
  medium: { min: -0.15, max: 0.15 },
  high: { min: -0.35, max: 0.35 },
};

// Timeframe-specific volatility multipliers for natural candle behavior
const TIMEFRAME_VOLATILITY: Record<TimeframeValue, number> = {
  5: 0.4,    // 5s candles: smaller, faster movements
  15: 0.6,   // 15s candles: slightly larger
  30: 0.8,   // 30s candles: balanced
  60: 1.0,   // 1m candles: normal
  300: 1.4,  // 5m candles: larger movements
  900: 1.8,  // 15m candles: largest movements
};

// Fallback prices for OTC markets
const FALLBACK_PRICES: Record<string, number> = {
  'OTC-EUR/USD': 1.0850,
  'OTC-GBP/USD': 1.2650,
  'OTC-USD/JPY': 149.50,
  'OTC-BTC/USD': 67000,
  'OTC-ETH/USD': 3500,
  'OTC-GOLD': 2050,
  'EUR/USD': 1.0850,
  'GBP/USD': 1.2650,
  'USD/JPY': 149.50,
  'AUD/USD': 0.6550,
  'BTC/USDT': 67000,
  'ETH/USDT': 3500,
};

/**
 * Unified Candle Engine - Manages real-time candle generation for all market types
 * Provides continuous, smooth price movements and accurate candle lifecycle management
 */
export function useCandleEngine({
  symbol,
  currentPrice,
  timeframe,
  enabled = true,
}: CandleEngineConfig): CandleEngineReturn {
  // === STATE ===
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [candleTimeRemaining, setCandleTimeRemaining] = useState<number>(timeframe);
  const [candleProgress, setCandleProgress] = useState<number>(0);
  const [isEngineRunning, setIsEngineRunning] = useState(false);
  const [priceDirection, setPriceDirection] = useState<'up' | 'down' | 'neutral'>('neutral');
  const [lastTickTime, setLastTickTime] = useState<number>(Date.now());
  
  // === REFS FOR TIMER MANAGEMENT ===
  const tickIntervalRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const candleStartTimeRef = useRef<number>(0);
  const lastPriceRef = useRef<number>(0);
  const previousPriceRef = useRef<number>(0);
  const symbolRef = useRef<string>(symbol);
  const timeframeRef = useRef<TimeframeValue>(timeframe);
  const isInitializedRef = useRef(false);
  const engineIdRef = useRef<number>(0); // Unique ID to track engine instances
  
  // === OTC SETTINGS ===
  const { data: otcSettings } = useOTCSettings();
  const volatility = otcSettings?.volatility_level || 'medium';
  const marketSpeed = otcSettings?.market_speed || 'normal';
  const speedConfig = MARKET_SPEED_CONFIGS[marketSpeed];
  
  // === DATA SOURCE DETECTION ===
  const isForex = isForexSymbol(symbol);
  const isOTC = isOTCSymbol(symbol);
  const canUseBinance = !isForex && !isOTC && supportsRealKlines(symbol) && supportsRealTimeframe(timeframe);
  
  // Binance data for live crypto
  const binanceInterval = toBinanceInterval(timeframe);
  const {
    candles: binanceCandles,
    currentCandle: binanceCurrentCandle,
    isLoading: binanceLoading,
    isRealData,
    isConnected,
  } = useBinanceKlines({
    symbol,
    interval: binanceInterval,
    enabled: canUseBinance && enabled,
  });

  // Data source label
  const dataSource = useMemo((): 'binance' | 'forex' | 'otc' | 'simulated' => {
    if (isOTC) return 'otc';
    if (isForex) return 'forex';
    if (canUseBinance && isRealData) return 'binance';
    return 'simulated';
  }, [isOTC, isForex, canUseBinance, isRealData]);

  // === HELPER: Get price for initialization ===
  const getInitialPrice = useCallback((): number => {
    if (currentPrice > 0) return currentPrice;
    return FALLBACK_PRICES[symbol] || 100;
  }, [currentPrice, symbol]);

  // === HELPER: Generate smooth random price movement with timeframe awareness ===
  const generatePriceTick = useCallback((price: number, tickVolatility: number): number => {
    // Use Gaussian-like distribution for more realistic price movements
    const u1 = Math.random();
    const u2 = Math.random();
    const gaussian = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    
    // Apply timeframe-specific volatility multiplier
    const timeframeMultiplier = TIMEFRAME_VOLATILITY[timeframe] || 1.0;
    
    // Add some randomness to direction changes (momentum simulation)
    const momentumBias = (Math.random() > 0.5 ? 1 : -1) * 0.2;
    
    // Scale by volatility with timeframe adjustment
    const change = (gaussian + momentumBias) * (tickVolatility / 100) * 0.4 * timeframeMultiplier;
    const newPrice = price * (1 + change);
    
    // Prevent extreme movements - scaled by timeframe
    const maxChange = (tickVolatility / 100) * timeframeMultiplier;
    const clampedPrice = Math.max(
      price * (1 - maxChange),
      Math.min(price * (1 + maxChange), newPrice)
    );
    
    return clampedPrice;
  }, [timeframe]);

  // === HELPER: Generate OHLC for a candle with timeframe awareness ===
  const generateCandleOHLC = useCallback((open: number, vol: 'low' | 'medium' | 'high' = 'medium', tf: TimeframeValue = 60) => {
    const settings = VOLATILITY_SETTINGS[vol];
    const tfMultiplier = TIMEFRAME_VOLATILITY[tf] || 1.0;
    
    // Apply timeframe-based volatility scaling
    const scaledMin = settings.min * tfMultiplier;
    const scaledMax = settings.max * tfMultiplier;
    const percentChange = scaledMin + Math.random() * (scaledMax - scaledMin);
    const close = open * (1 + percentChange / 100);
    
    // Generate more realistic wicks - larger for longer timeframes
    const range = Math.abs(close - open);
    const wickMultiplier = (0.3 + Math.random() * 0.5) * tfMultiplier;
    
    // Add random wick behavior - sometimes larger upper, sometimes larger lower
    const upperBias = Math.random();
    const lowerBias = 1 - upperBias;
    const upperWick = range * wickMultiplier * upperBias + (open * 0.0002 * tfMultiplier);
    const lowerWick = range * wickMultiplier * lowerBias + (open * 0.0002 * tfMultiplier);
    
    const high = Math.max(open, close) + upperWick;
    const low = Math.min(open, close) - lowerWick;
    
    return { open, high, low, close };
  }, []);

  // === CLEAR ALL INTERVALS ===
  const clearAllIntervals = useCallback(() => {
    if (tickIntervalRef.current !== null) {
      clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  // === INITIALIZE CANDLES ===
  const initializeCandles = useCallback((preservePrice?: number) => {
    // Use preserved price from previous candle, or get new initial price
    const initialPrice = preservePrice && preservePrice > 0 ? preservePrice : getInitialPrice();
    if (initialPrice <= 0) return;
    
    const now = Date.now();
    const candleDurationMs = timeframe * 1000;
    
    // Align to candle boundary for consistent timing
    const candleStartTime = Math.floor(now / candleDurationMs) * candleDurationMs;
    
    // Generate historical candles - start from a price that leads to current price
    // Generate more candles for better chart view (100 candles)
    const historicalCandles: Candle[] = [];
    let price = initialPrice * (0.997 + Math.random() * 0.006);
    
    // Calculate candle size scaling based on timeframe
    // Shorter timeframes = smaller candles, longer = bigger
    const tfScale = TIMEFRAME_VOLATILITY[timeframe] || 1.0;
    
    for (let i = 100; i >= 1; i--) {
      const candleTime = candleStartTime - (i * candleDurationMs);
      const ohlc = generateCandleOHLC(price, volatility, timeframe);
      
      // Each historical candle has unique timestamp
      historicalCandles.push({
        time: candleTime,
        ...ohlc,
      });
      
      price = ohlc.close;
    }
    
    // Make the last historical candle close at our target price for continuity
    if (historicalCandles.length > 0) {
      const lastHistorical = historicalCandles[historicalCandles.length - 1];
      lastHistorical.close = initialPrice;
      lastHistorical.high = Math.max(lastHistorical.high, initialPrice);
      lastHistorical.low = Math.min(lastHistorical.low, initialPrice);
    }
    
    // Set all state in one batch
    setCandles(historicalCandles);
    
    // Initialize current candle - ALWAYS starts from initial price for continuity
    candleStartTimeRef.current = candleStartTime;
    lastPriceRef.current = initialPrice;
    previousPriceRef.current = initialPrice;
    
    // CRITICAL: Immediately set price in store so trades have correct entry price
    // This ensures even the first trade uses the correct initialized price
    otcPriceStore.setPrice(symbol, initialPrice);
    console.log(`[CandleEngine] Initialized price store for ${symbol}: $${initialPrice}`);
    
    const newCurrentCandle = {
      time: candleStartTime,
      open: initialPrice,
      high: initialPrice,
      low: initialPrice,
      close: initialPrice,
    };
    setCurrentCandle(newCurrentCandle);
    
    // Calculate initial countdown based on aligned time
    const elapsed = (now - candleStartTime) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress((elapsed / timeframe) * 100);
    
    isInitializedRef.current = true;
  }, [getInitialPrice, timeframe, volatility, generateCandleOHLC]);

  // === CLOSE CURRENT CANDLE AND START NEW ONE ===
  const closeAndStartNewCandle = useCallback(() => {
    if (!currentCandle) return;
    
    // Get a snapshot of the candle to close
    const candleToClose = { ...currentCandle };
    
    // Add closed candle to history - use functional update
    setCandles(prev => {
      // Prevent adding duplicate candles (same time)
      const lastCandle = prev[prev.length - 1];
      if (lastCandle && lastCandle.time === candleToClose.time) {
        return prev; // Skip duplicate
      }
      const updated = [...prev, candleToClose];
      return updated.slice(-150); // Keep last 150 candles
    });
    
    // Calculate new candle start time (aligned to timeframe)
    const now = Date.now();
    const candleDurationMs = timeframe * 1000;
    const newCandleStart = Math.floor(now / candleDurationMs) * candleDurationMs;
    
    // Ensure new candle has different time than old one
    const finalStart = newCandleStart <= candleToClose.time 
      ? candleToClose.time + candleDurationMs 
      : newCandleStart;
    
    candleStartTimeRef.current = finalStart;
    
    // Start new candle with current price
    const openPrice = lastPriceRef.current > 0 ? lastPriceRef.current : candleToClose.close;
    setCurrentCandle({
      time: finalStart,
      open: openPrice,
      high: openPrice,
      low: openPrice,
      close: openPrice,
    });
    
    // Reset countdown
    const elapsed = (now - finalStart) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress(Math.max(0, (elapsed / timeframe) * 100));
  }, [currentCandle, timeframe]);

  // === PRICE TICK UPDATE ===
  const updatePriceTick = useCallback(() => {
    // Use speed config volatility if available, else fallback to OTC settings
    const tickVolatility = speedConfig.volatility / 5;
    
    previousPriceRef.current = lastPriceRef.current;
    const newPrice = generatePriceTick(lastPriceRef.current, tickVolatility);
    lastPriceRef.current = newPrice;
    
    // CRITICAL: Update global price store so trade placement uses exact tick price
    // This ensures entry price matches what's displayed on the chart
    otcPriceStore.setPrice(symbol, newPrice);
    
    // Determine price direction for animation
    const direction = newPrice > previousPriceRef.current ? 'up' : 
                     newPrice < previousPriceRef.current ? 'down' : 'neutral';
    setPriceDirection(direction);
    setLastTickTime(Date.now());
    
    setCurrentCandle(prev => {
      if (!prev) return null;
      return {
        ...prev,
        high: Math.max(prev.high, newPrice),
        low: Math.min(prev.low, newPrice),
        close: newPrice,
      };
    });
  }, [speedConfig.volatility, generatePriceTick, symbol]);

  // === COUNTDOWN UPDATE ===
  const updateCountdown = useCallback(() => {
    const now = Date.now();
    const candleDurationMs = timeframe * 1000;
    const elapsed = now - candleStartTimeRef.current;
    const remaining = Math.max(0, candleDurationMs - elapsed) / 1000;
    const progress = Math.min(100, (elapsed / candleDurationMs) * 100);
    
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress(progress);
    
    // Check if candle should close
    if (remaining <= 0) {
      closeAndStartNewCandle();
    }
  }, [timeframe, closeAndStartNewCandle]);

  // === START ENGINE ===
  const startEngine = useCallback(() => {
    if (isEngineRunning) return;
    
    // Increment engine ID to track this instance
    engineIdRef.current += 1;
    const currentEngineId = engineIdRef.current;
    
    // Clear any existing intervals
    clearAllIntervals();
    
    // Initialize if needed
    if (!isInitializedRef.current || candles.length === 0) {
      initializeCandles();
    }
    
    // Start tick updates based on market speed setting
    tickIntervalRef.current = window.setInterval(() => {
      if (engineIdRef.current !== currentEngineId) return;
      updatePriceTick();
    }, speedConfig.tickInterval);
    
    // Start countdown updates (every 50ms for smooth countdown)
    countdownIntervalRef.current = window.setInterval(() => {
      if (engineIdRef.current !== currentEngineId) return;
      updateCountdown();
    }, 50);
    
    setIsEngineRunning(true);
  }, [isEngineRunning, candles.length, clearAllIntervals, initializeCandles, updatePriceTick, updateCountdown, speedConfig.tickInterval]);

  // === STOP ENGINE ===
  const stopEngine = useCallback(() => {
    clearAllIntervals();
    engineIdRef.current += 1; // Invalidate any running callbacks
    setIsEngineRunning(false);
  }, [clearAllIntervals]);

  // === RESET CANDLES ===
  const resetCandles = useCallback(() => {
    stopEngine();
    isInitializedRef.current = false;
    setCandles([]);
    setCurrentCandle(null);
    setCandleTimeRemaining(timeframe);
    setCandleProgress(0);
    
    // Restart after a brief delay
    setTimeout(() => {
      if (!canUseBinance && enabled) {
        initializeCandles();
        startEngine();
      }
    }, 50);
  }, [stopEngine, timeframe, canUseBinance, enabled, initializeCandles, startEngine]);

  // === HANDLE SYMBOL/TIMEFRAME CHANGE ===
  useEffect(() => {
    const symbolChanged = symbolRef.current !== symbol;
    const timeframeChanged = timeframeRef.current !== timeframe;
    
    if (symbolChanged || timeframeChanged) {
      // Preserve current price for continuity when only timeframe changes
      const preservedPrice = !symbolChanged && timeframeChanged && lastPriceRef.current > 0 
        ? lastPriceRef.current 
        : undefined;
      
      // CRITICAL: Clear old symbol's price from store on symbol change
      if (symbolChanged) {
        otcPriceStore.clearPrice(symbolRef.current);
      }
      
      symbolRef.current = symbol;
      timeframeRef.current = timeframe;
      
      // Increment engine ID to invalidate old callbacks
      engineIdRef.current += 1;
      
      // Full reset on change - clear everything properly
      stopEngine();
      isInitializedRef.current = false;
      setCandles([]);
      setCurrentCandle(null);
      setCandleTimeRemaining(timeframe);
      setCandleProgress(0);
      lastPriceRef.current = 0;
      previousPriceRef.current = 0;
      candleStartTimeRef.current = 0;
      
      // Reinitialize for simulated sources with preserved price
      if (!canUseBinance && enabled) {
        // Use longer delay for complete state reset
        setTimeout(() => {
          if (symbolRef.current === symbol && timeframeRef.current === timeframe) {
            initializeCandles(preservedPrice);
          }
        }, 100);
      }
    }
  }, [symbol, timeframe, canUseBinance, enabled, stopEngine, initializeCandles]);

  // === START ENGINE FOR OTC/FOREX/SIMULATED ===
  useEffect(() => {
    // Skip if using Binance live data or disabled
    if (canUseBinance || !enabled) {
      stopEngine();
      return;
    }
    
    // For OTC/Forex/Simulated: Initialize and start immediately
    if (!isInitializedRef.current) {
      initializeCandles();
    }
    
    // Start engine after a brief delay to ensure candles are set
    const startTimeout = setTimeout(() => {
      if (!isEngineRunning && isInitializedRef.current) {
        startEngine();
      }
    }, 100);
    
    return () => {
      clearTimeout(startTimeout);
      stopEngine();
    };
  }, [canUseBinance, enabled, symbol, timeframe]);
  
  // === ENSURE ENGINE RUNS WHEN CANDLES ARE READY ===
  useEffect(() => {
    if (canUseBinance || !enabled) return;
    
    // Start engine once candles are initialized
    if (candles.length > 0 && !isEngineRunning) {
      startEngine();
    }
  }, [candles.length, isEngineRunning, canUseBinance, enabled, startEngine]);

  // === SYNC EXTERNAL PRICE (for forex/OTC with external data) ===
  useEffect(() => {
    if (canUseBinance || currentPrice <= 0) return;
    
    // Update last price reference with external price if it's significantly different
    const priceDiff = Math.abs(currentPrice - lastPriceRef.current) / lastPriceRef.current;
    if (priceDiff > 0.001) { // Only sync if > 0.1% difference
      // Track direction for flash effect
      const direction = currentPrice > lastPriceRef.current ? 'up' : 
                       currentPrice < lastPriceRef.current ? 'down' : 'neutral';
      setPriceDirection(direction);
      setLastTickTime(Date.now());
      previousPriceRef.current = lastPriceRef.current;
      lastPriceRef.current = currentPrice;
      
      setCurrentCandle(prev => {
        if (!prev) return null;
        return {
          ...prev,
          high: Math.max(prev.high, currentPrice),
          low: Math.min(prev.low, currentPrice),
          close: currentPrice,
        };
      });
    }
  }, [currentPrice, canUseBinance]);

  // === COUNTDOWN FOR BINANCE CANDLES ===
  useEffect(() => {
    if (!canUseBinance || !binanceCurrentCandle) return;
    
    const updateBinanceCountdown = () => {
      const now = Date.now();
      const candleEndTime = binanceCurrentCandle.time + timeframe * 1000;
      const remaining = Math.max(0, (candleEndTime - now) / 1000);
      const elapsed = (now - binanceCurrentCandle.time) / 1000;
      const progress = Math.min(100, (elapsed / timeframe) * 100);
      
      setCandleTimeRemaining(Math.ceil(remaining));
      setCandleProgress(progress);
    };
    
    updateBinanceCountdown();
    const interval = setInterval(updateBinanceCountdown, 50);
    
    return () => clearInterval(interval);
  }, [canUseBinance, binanceCurrentCandle, timeframe]);

  // === CLEANUP ON UNMOUNT ===
  useEffect(() => {
    return () => {
      clearAllIntervals();
      engineIdRef.current += 1;
      // Clear price from store when unmounting
      otcPriceStore.clearPrice(symbol);
    };
  }, [clearAllIntervals, symbol]);

  // === RETURN DATA ===
  const finalCandles = canUseBinance ? binanceCandles : candles;
  const finalCurrentCandle = canUseBinance ? binanceCurrentCandle : currentCandle;
  const isLoading = canUseBinance ? binanceLoading : !isInitializedRef.current && candles.length === 0;

  return {
    candles: finalCandles,
    currentCandle: finalCurrentCandle,
    candleTimeRemaining,
    candleProgress,
    priceDirection,
    lastTickTime,
    isLoading,
    isLiveData: canUseBinance && isRealData,
    dataSource,
    isConnected: canUseBinance ? isConnected : isEngineRunning,
    marketSpeed,
    resetCandles,
  };
}

// Re-export helpers
export { supportsRealKlines, supportsRealTimeframe, toBinanceInterval };
