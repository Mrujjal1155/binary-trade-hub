import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useBinanceKlines, supportsRealKlines, supportsRealTimeframe, toBinanceInterval, Candle } from './useBinanceKlines';
import { isForexSymbol } from './useForexRates';
import { isOTCSymbol } from './useOTCMarketPrices';
import { useOTCSettings } from './useOTCSettings';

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
  
  // Status
  isLoading: boolean;
  isLiveData: boolean;
  dataSource: 'binance' | 'forex' | 'otc' | 'simulated';
  isConnected: boolean;
  
  // Actions
  resetCandles: () => void;
}

// Volatility settings for OTC/simulated
const VOLATILITY_SETTINGS = {
  low: { min: -0.05, max: 0.05 },
  medium: { min: -0.15, max: 0.15 },
  high: { min: -0.30, max: 0.30 },
};

export function useCandleEngine({
  symbol,
  currentPrice,
  timeframe,
  enabled = true,
}: CandleEngineConfig): CandleEngineReturn {
  // State
  const [simulatedCandles, setSimulatedCandles] = useState<Candle[]>([]);
  const [simulatedCurrentCandle, setSimulatedCurrentCandle] = useState<Candle | null>(null);
  const [candleTimeRemaining, setCandleTimeRemaining] = useState<number>(timeframe);
  const [candleProgress, setCandleProgress] = useState<number>(0);
  
  // Refs for timer management
  const candleStartTimeRef = useRef<number>(Date.now());
  const tickIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const candleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastPriceRef = useRef<number>(currentPrice);
  const symbolRef = useRef<string>(symbol);
  const timeframeRef = useRef<TimeframeValue>(timeframe);
  
  // OTC settings
  const { data: otcSettings } = useOTCSettings();
  
  // Determine data source
  const isForex = isForexSymbol(symbol);
  const isOTC = isOTCSymbol(symbol);
  const canUseBinance = !isForex && !isOTC && supportsRealKlines(symbol) && supportsRealTimeframe(timeframe);
  
  // Use Binance for live crypto data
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

  // Data source determination
  const dataSource = useMemo((): 'binance' | 'forex' | 'otc' | 'simulated' => {
    if (isOTC) return 'otc';
    if (isForex) return 'forex';
    if (canUseBinance && isRealData) return 'binance';
    return 'simulated';
  }, [isOTC, isForex, canUseBinance, isRealData]);

  // Generate realistic OHLC values
  const generateCandleOHLC = useCallback((open: number, volatility: 'low' | 'medium' | 'high' = 'medium') => {
    const settings = VOLATILITY_SETTINGS[volatility];
    const percentChange = settings.min + Math.random() * (settings.max - settings.min);
    const close = open * (1 + percentChange / 100);
    
    const range = Math.abs(close - open);
    const wickMultiplier = 0.2 + Math.random() * 0.3;
    const upperWick = range * wickMultiplier * Math.random();
    const lowerWick = range * wickMultiplier * Math.random();
    
    const high = Math.max(open, close) + upperWick;
    const low = Math.min(open, close) - lowerWick;
    
    return { open, high, low, close };
  }, []);

  // Get a fallback price for OTC markets based on symbol
  const getFallbackPrice = useCallback((sym: string): number => {
    const fallbackPrices: Record<string, number> = {
      'OTC-EUR/USD': 1.0850,
      'OTC-GBP/USD': 1.2650,
      'OTC-USD/JPY': 149.50,
      'OTC-BTC/USD': 67000,
      'OTC-ETH/USD': 3500,
      'OTC-GOLD': 2050,
      'EUR/USD': 1.0850,
      'GBP/USD': 1.2650,
      'USD/JPY': 149.50,
    };
    return fallbackPrices[sym] || 100;
  }, []);

  // Initialize candles for non-Binance sources
  const initializeSimulatedCandles = useCallback(() => {
    // Use currentPrice if available, otherwise use fallback
    const priceToUse = currentPrice > 0 ? currentPrice : getFallbackPrice(symbol);
    if (priceToUse <= 0) return;
    
    const now = Date.now();
    const candleDurationMs = timeframe * 1000;
    const volatility = otcSettings?.volatility_level || 'medium';
    
    // Generate historical candles
    const historicalCandles: Candle[] = [];
    let price = priceToUse * (0.995 + Math.random() * 0.01); // Start slightly off current
    
    for (let i = 60; i >= 1; i--) {
      const candleTime = now - (i * candleDurationMs);
      const ohlc = generateCandleOHLC(price, volatility);
      
      historicalCandles.push({
        time: candleTime,
        ...ohlc,
      });
      
      price = ohlc.close;
    }
    
    setSimulatedCandles(historicalCandles);
    
    // Initialize current candle
    candleStartTimeRef.current = now;
    lastPriceRef.current = priceToUse;
    
    setSimulatedCurrentCandle({
      time: now,
      open: priceToUse,
      high: priceToUse,
      low: priceToUse,
      close: priceToUse,
    });
    
    // Reset countdown
    setCandleTimeRemaining(timeframe);
    setCandleProgress(0);
  }, [currentPrice, symbol, timeframe, otcSettings?.volatility_level, generateCandleOHLC, getFallbackPrice]);

  // Clear all intervals
  const clearAllIntervals = useCallback(() => {
    if (tickIntervalRef.current) {
      clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    if (candleIntervalRef.current) {
      clearInterval(candleIntervalRef.current);
      candleIntervalRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  // Start a new candle cycle
  const startNewCandle = useCallback(() => {
    if (!simulatedCurrentCandle) return;
    
    // Close current candle and add to history
    setSimulatedCandles(prev => {
      const updated = [...prev, simulatedCurrentCandle];
      return updated.slice(-100); // Keep last 100 candles
    });
    
    // Start new candle
    const now = Date.now();
    candleStartTimeRef.current = now;
    
    setSimulatedCurrentCandle({
      time: now,
      open: lastPriceRef.current,
      high: lastPriceRef.current,
      low: lastPriceRef.current,
      close: lastPriceRef.current,
    });
    
    // Reset countdown
    setCandleTimeRemaining(timeframe);
    setCandleProgress(0);
  }, [simulatedCurrentCandle, timeframe]);

  // Price tick update
  const updatePriceTick = useCallback(() => {
    const volatility = otcSettings?.volatility_level || 'medium';
    const volatilitySettings = VOLATILITY_SETTINGS[volatility];
    
    // Micro-movement within candle (1/10th of candle volatility)
    const microVolatility = volatilitySettings.max / 10;
    const tickChange = (Math.random() - 0.5) * 2 * (microVolatility / 100);
    const newPrice = lastPriceRef.current * (1 + tickChange);
    
    lastPriceRef.current = newPrice;
    
    setSimulatedCurrentCandle(prev => {
      if (!prev) return null;
      return {
        ...prev,
        high: Math.max(prev.high, newPrice),
        low: Math.min(prev.low, newPrice),
        close: newPrice,
      };
    });
  }, [otcSettings?.volatility_level]);

  // Countdown timer update
  const updateCountdown = useCallback(() => {
    const now = Date.now();
    const elapsed = (now - candleStartTimeRef.current) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    const progress = Math.min(100, (elapsed / timeframe) * 100);
    
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress(progress);
    
    // Check if candle should close
    if (remaining <= 0) {
      startNewCandle();
    }
  }, [timeframe, startNewCandle]);

  // Handle symbol or timeframe change - reset everything
  useEffect(() => {
    const symbolChanged = symbolRef.current !== symbol;
    const timeframeChanged = timeframeRef.current !== timeframe;
    
    if (symbolChanged || timeframeChanged) {
      symbolRef.current = symbol;
      timeframeRef.current = timeframe;
      
      // Clear old intervals
      clearAllIntervals();
      
      // Reset candles for new symbol/timeframe (even if currentPrice is 0, use fallback)
      if (!canUseBinance) {
        setSimulatedCandles([]);
        setSimulatedCurrentCandle(null);
        
        // Re-initialize after a brief delay to ensure cleanup
        setTimeout(() => {
          initializeSimulatedCandles();
        }, 50);
      }
    }
  }, [symbol, timeframe, canUseBinance, clearAllIntervals, initializeSimulatedCandles]);

  // Initialize simulated candles when needed (first load or after reset)
  useEffect(() => {
    if (canUseBinance || !enabled) return;
    
    // Initialize if no candles exist (will use fallback price if currentPrice is 0)
    if (simulatedCandles.length === 0) {
      initializeSimulatedCandles();
    }
  }, [canUseBinance, enabled, simulatedCandles.length, initializeSimulatedCandles]);

  // Run simulated engine for non-Binance sources
  useEffect(() => {
    if (canUseBinance || !enabled || simulatedCandles.length === 0) {
      clearAllIntervals();
      return;
    }
    
    // Clear any existing intervals
    clearAllIntervals();
    
    // Start price tick updates (every 100ms for smooth movement)
    tickIntervalRef.current = setInterval(updatePriceTick, 100);
    
    // Start countdown updates (every 100ms for smooth countdown)
    countdownIntervalRef.current = setInterval(updateCountdown, 100);
    
    return () => {
      clearAllIntervals();
    };
  }, [canUseBinance, enabled, simulatedCandles.length, updatePriceTick, updateCountdown, clearAllIntervals]);

  // Update current candle with external price (for forex/OTC)
  useEffect(() => {
    if (canUseBinance || currentPrice <= 0) return;
    
    lastPriceRef.current = currentPrice;
    
    setSimulatedCurrentCandle(prev => {
      if (!prev) return null;
      return {
        ...prev,
        high: Math.max(prev.high, currentPrice),
        low: Math.min(prev.low, currentPrice),
        close: currentPrice,
      };
    });
  }, [currentPrice, canUseBinance]);

  // Calculate countdown for Binance candles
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
    const interval = setInterval(updateBinanceCountdown, 100);
    
    return () => clearInterval(interval);
  }, [canUseBinance, binanceCurrentCandle, timeframe]);

  // Reset function
  const resetCandles = useCallback(() => {
    clearAllIntervals();
    setSimulatedCandles([]);
    setSimulatedCurrentCandle(null);
    
    if (!canUseBinance && currentPrice > 0) {
      setTimeout(() => {
        initializeSimulatedCandles();
      }, 50);
    }
  }, [canUseBinance, currentPrice, clearAllIntervals, initializeSimulatedCandles]);

  // Determine which candles to use
  const candles = canUseBinance ? binanceCandles : simulatedCandles;
  const currentCandle = canUseBinance ? binanceCurrentCandle : simulatedCurrentCandle;
  const isLoading = canUseBinance ? binanceLoading : simulatedCandles.length === 0;

  return {
    candles,
    currentCandle,
    candleTimeRemaining,
    candleProgress,
    isLoading,
    isLiveData: canUseBinance && isRealData,
    dataSource,
    isConnected: canUseBinance ? isConnected : true,
    resetCandles,
  };
}

// Re-export helpers
export { supportsRealKlines, supportsRealTimeframe, toBinanceInterval };
