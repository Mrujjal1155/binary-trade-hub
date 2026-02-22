import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useBinanceKlines, supportsRealKlines, supportsRealTimeframe, toBinanceInterval, Candle } from './useBinanceKlines';
import { isForexSymbol } from './useForexRates';
import { isOTCSymbol } from './useOTCMarketPrices';
import { useOTCSettings, MARKET_SPEED_CONFIGS, MarketSpeed } from './useOTCSettings';
import { otcPriceStore } from '@/stores/otcPriceStore';
import { createCandleRandom, createTickRandom } from '@/utils/seededRandom';
import { getServerTime } from './useServerTimeSync';

export type { Candle };

export type TimeframeValue = 5 | 15 | 30 | 60 | 300 | 900;

export interface CandleEngineConfig {
  symbol: string;
  currentPrice: number;
  timeframe: TimeframeValue;
  enabled?: boolean;
}

export interface CandleEngineReturn {
  candles: Candle[];
  currentCandle: Candle | null;
  candleTimeRemaining: number;
  candleProgress: number;
  priceDirection: 'up' | 'down' | 'neutral';
  lastTickTime: number;
  isLoading: boolean;
  isLiveData: boolean;
  dataSource: 'binance' | 'forex' | 'otc' | 'simulated';
  isConnected: boolean;
  marketSpeed: MarketSpeed;
  resetCandles: () => void;
  loadMoreCandles: () => Promise<void>;
  cancelLoadMore: () => void;
  isLoadingMore: boolean;
  hasMoreCandles: boolean;
}

// Volatility settings for OTC/simulated markets
const VOLATILITY_SETTINGS = {
  low: { min: -0.10, max: 0.10 },
  medium: { min: -0.25, max: 0.25 },
  high: { min: -0.50, max: 0.50 },
};

// Timeframe-specific volatility multipliers
const TIMEFRAME_VOLATILITY: Record<TimeframeValue, number> = {
  5: 0.6, 15: 0.75, 30: 0.9, 60: 1.0, 300: 1.3, 900: 1.6,
};

// Tick rate per timeframe (ms between ticks)
const TIMEFRAME_TICK_RATE: Record<TimeframeValue, number> = {
  5: 150, 15: 200, 30: 250, 60: 300, 300: 400, 900: 500,
};

// Fallback prices
const FALLBACK_PRICES: Record<string, number> = {
  'OTC-EUR/USD': 1.0850, 'OTC-GBP/USD': 1.2650, 'OTC-USD/JPY': 149.50,
  'OTC-BTC/USD': 67000, 'OTC-ETH/USD': 3500, 'OTC-GOLD': 2050,
  'EUR/USD': 1.0850, 'GBP/USD': 1.2650, 'USD/JPY': 149.50,
  'AUD/USD': 0.6550, 'BTC/USDT': 67000, 'ETH/USDT': 3500,
};

/**
 * Get the aligned candle start time for a given timestamp and timeframe.
 * Candles always start at times divisible by the timeframe.
 * e.g. for 5s: 0, 5, 10, 15... for 60s: 0, 60, 120...
 */
function getAlignedCandleStart(timestampMs: number, timeframeSec: number): number {
  const tfMs = timeframeSec * 1000;
  return Math.floor(timestampMs / tfMs) * tfMs;
}

/**
 * Unified Candle Engine - Uses strict global time alignment.
 * Candles open/close at exact boundaries: floor(time / timeframe) * timeframe.
 * No setInterval-based candle creation. Tick-driven transitions only.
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
  const [lastTickTime, setLastTickTime] = useState<number>(getServerTime());
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreCandles, setHasMoreCandles] = useState(true);

  // === REFS ===
  const tickIntervalRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const currentCandleStartRef = useRef<number>(0); // aligned start of current candle
  const lastPriceRef = useRef<number>(0);
  const previousPriceRef = useRef<number>(0);
  const symbolRef = useRef<string>(symbol);
  const timeframeRef = useRef<TimeframeValue>(timeframe);
  const isInitializedRef = useRef(false);
  const engineIdRef = useRef<number>(0);
  const currentCandleRef = useRef<Candle | null>(null); // mirror for tick callback
  const candlesRef = useRef<Candle[]>([]); // mirror for tick callback
  const loadingMoreRef = useRef(false);

  // Keep refs in sync with state
  useEffect(() => { currentCandleRef.current = currentCandle; }, [currentCandle]);
  useEffect(() => { candlesRef.current = candles; }, [candles]);

  // === OTC SETTINGS ===
  const { data: otcSettings } = useOTCSettings();
  const volatility = otcSettings?.volatility_level || 'medium';
  const marketSpeed = otcSettings?.market_speed || 'normal';
  const speedConfig = MARKET_SPEED_CONFIGS[marketSpeed];

  // === DATA SOURCE DETECTION ===
  const isForex = isForexSymbol(symbol);
  const isOTC = isOTCSymbol(symbol);
  const canUseBinance = !isForex && !isOTC && supportsRealKlines(symbol) && supportsRealTimeframe(timeframe);

  const binanceInterval = toBinanceInterval(timeframe);
  const {
    candles: binanceCandles,
    currentCandle: binanceCurrentCandle,
    isLoading: binanceLoading,
    error: binanceError,
    isRealData,
    isConnected,
  } = useBinanceKlines({ symbol, interval: binanceInterval, enabled: canUseBinance && enabled });

  // If Binance failed or returned no data after loading, fall back to simulated
  const binanceFailed = canUseBinance && !binanceLoading && (!!binanceError || (!isRealData && binanceCandles.length === 0));
  const effectiveCanUseBinance = canUseBinance && !binanceFailed;

  const dataSource = useMemo((): 'binance' | 'forex' | 'otc' | 'simulated' => {
    if (isOTC) return 'otc';
    if (isForex) return 'forex';
    if (effectiveCanUseBinance && isRealData) return 'binance';
    return 'simulated';
  }, [isOTC, isForex, effectiveCanUseBinance, isRealData]);

  const getInitialPrice = useCallback((): number => {
    if (currentPrice > 0) return currentPrice;
    return FALLBACK_PRICES[symbol] || 100;
  }, [currentPrice, symbol]);

  // Momentum state
  const momentumRef = useRef<number>(0);
  const trendStrengthRef = useRef<number>(0);

  // === HELPER: Generate price tick ===
  const generatePriceTick = useCallback((price: number, tickVolatility: number, tickSeed?: () => number): number => {
    const rng = tickSeed || Math.random;
    const u1 = Math.max(0.0001, rng()); // Avoid log(0)
    const u2 = rng();
    const gaussian = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const timeframeMultiplier = TIMEFRAME_VOLATILITY[timeframe] || 1.0;

    if (rng() < 0.15) {
      momentumRef.current = (rng() - 0.5) * 2;
      trendStrengthRef.current = 0.3 + rng() * 0.4;
    }

    const momentumComponent = momentumRef.current * trendStrengthRef.current * 0.5;
    const randomComponent = gaussian * 0.8;
    const combinedChange = (momentumComponent + randomComponent) * (tickVolatility / 100) * 0.5 * timeframeMultiplier;
    const newPrice = price * (1 + combinedChange);
    const maxChange = (tickVolatility / 100) * timeframeMultiplier * 1.5;

    return Math.max(price * (1 - maxChange), Math.min(price * (1 + maxChange), newPrice));
  }, [timeframe]);

  // === HELPER: Generate OHLC ===
  const generateCandleOHLC = useCallback((open: number, vol: 'low' | 'medium' | 'high' = 'medium', tf: TimeframeValue = 60, rng: () => number = Math.random) => {
    const settings = VOLATILITY_SETTINGS[vol];
    const tfMultiplier = TIMEFRAME_VOLATILITY[tf] || 1.0;
    const scaledMin = settings.min * tfMultiplier;
    const scaledMax = settings.max * tfMultiplier;
    const percentChange = scaledMin + rng() * (scaledMax - scaledMin);
    const close = open * (1 + percentChange / 100);
    const range = Math.abs(close - open);
    const wickMultiplier = (0.3 + rng() * 0.5) * tfMultiplier;
    const upperBias = rng();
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

  // === INITIALIZE CANDLES (with time-aligned boundaries) ===
  const initializeCandles = useCallback((preservePrice?: number) => {
    const initialPrice = preservePrice && preservePrice > 0 ? preservePrice : getInitialPrice();
    if (initialPrice <= 0) return;

    const now = getServerTime();
    const tfMs = timeframe * 1000;
    const currentAlignedStart = getAlignedCandleStart(now, timeframe);

    // Generate historical candles aligned to global time with seeded random
    const historicalCandles: Candle[] = [];
    
    // Use seeded random for initial price offset (deterministic per symbol+timeframe)
    const initRng = createCandleRandom(symbol, currentAlignedStart - (501 * tfMs));
    let price = initialPrice * (0.997 + initRng() * 0.006);

    for (let i = 500; i >= 1; i--) {
      const candleTime = currentAlignedStart - (i * tfMs);
      // Each candle gets its own deterministic seed based on symbol + time
      const candleRng = createCandleRandom(symbol, candleTime);
      const ohlc = generateCandleOHLC(price, volatility, timeframe, candleRng);
      historicalCandles.push({ time: candleTime, ...ohlc });
      price = ohlc.close;
    }

    // Last historical candle closes at initial price for continuity
    if (historicalCandles.length > 0) {
      const last = historicalCandles[historicalCandles.length - 1];
      last.close = initialPrice;
      last.high = Math.max(last.high, initialPrice);
      last.low = Math.min(last.low, initialPrice);
    }

    setCandles(historicalCandles);
    candlesRef.current = historicalCandles;

    // Initialize current candle at aligned boundary
    currentCandleStartRef.current = currentAlignedStart;
    lastPriceRef.current = initialPrice;
    previousPriceRef.current = initialPrice;

    otcPriceStore.setPrice(symbol, initialPrice);

    const newCurrentCandle: Candle = {
      time: currentAlignedStart,
      open: initialPrice,
      high: initialPrice,
      low: initialPrice,
      close: initialPrice,
    };
    setCurrentCandle(newCurrentCandle);
    currentCandleRef.current = newCurrentCandle;

    // Calculate initial countdown
    const elapsed = (now - currentAlignedStart) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress((elapsed / timeframe) * 100);

    isInitializedRef.current = true;
  }, [getInitialPrice, timeframe, volatility, generateCandleOHLC, symbol]);

  // === TICK-DRIVEN CANDLE TRANSITION ===
  // Called on every price tick - checks if we crossed a candle boundary
  const checkAndTransitionCandle = useCallback((now: number) => {
    const tfMs = timeframe * 1000;
    const newAlignedStart = getAlignedCandleStart(now, timeframe);

    // If the aligned start changed, we crossed a candle boundary
    if (newAlignedStart > currentCandleStartRef.current && currentCandleRef.current) {
      const closedCandle = { ...currentCandleRef.current };

      // Add closed candle to history
      setCandles(prev => {
        const lastCandle = prev[prev.length - 1];
        if (lastCandle && lastCandle.time === closedCandle.time) return prev;
        const updated = [...prev, closedCandle];
        return updated.slice(-999);
      });

      // Start new candle at aligned boundary
      currentCandleStartRef.current = newAlignedStart;
      const openPrice = lastPriceRef.current > 0 ? lastPriceRef.current : closedCandle.close;
      const newCandle: Candle = {
        time: newAlignedStart,
        open: openPrice,
        high: openPrice,
        low: openPrice,
        close: openPrice,
      };
      setCurrentCandle(newCandle);
      currentCandleRef.current = newCandle;
    }

    // Update countdown based on current time relative to aligned boundary
    const elapsed = (now - currentCandleStartRef.current) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress(Math.min(100, (elapsed / timeframe) * 100));
  }, [timeframe]);

  // === PRICE TICK UPDATE (also drives candle transitions) ===
  const updatePriceTick = useCallback(() => {
    const now = getServerTime();

    // FIRST: check candle boundary transition
    checkAndTransitionCandle(now);

    // THEN: generate new price tick with seeded random
    const tickVolatility = speedConfig.volatility / 5;
    previousPriceRef.current = lastPriceRef.current;
    
    // Use seeded random based on symbol + time rounded to tick interval
    const tickInterval = speedConfig.tickInterval || 300;
    const tickRng = createTickRandom(symbol, now, tickInterval);
    const newPrice = generatePriceTick(lastPriceRef.current, tickVolatility, tickRng);
    lastPriceRef.current = newPrice;

    otcPriceStore.setPrice(symbol, newPrice);

    const direction = newPrice > previousPriceRef.current ? 'up' :
                     newPrice < previousPriceRef.current ? 'down' : 'neutral';
    setPriceDirection(direction);
    setLastTickTime(now);

    setCurrentCandle(prev => {
      if (!prev) return null;
      const updated = {
        ...prev,
        high: Math.max(prev.high, newPrice),
        low: Math.min(prev.low, newPrice),
        close: newPrice,
      };
      currentCandleRef.current = updated;
      return updated;
    });
  }, [speedConfig.volatility, speedConfig.tickInterval, generatePriceTick, symbol, checkAndTransitionCandle]);

  // === COUNTDOWN UPDATE (high-frequency for smooth display) ===
  const updateCountdown = useCallback(() => {
    const now = getServerTime();
    checkAndTransitionCandle(now);
  }, [checkAndTransitionCandle]);

  // === START ENGINE ===
  const startEngine = useCallback(() => {
    if (isEngineRunning) return;

    engineIdRef.current += 1;
    const currentEngineId = engineIdRef.current;

    clearAllIntervals();

    if (!isInitializedRef.current || candlesRef.current.length === 0) {
      initializeCandles();
    }

    // Immediate first tick
    updatePriceTick();

    const timeframeTick = TIMEFRAME_TICK_RATE[timeframe] || 300;
    const effectiveTickInterval = Math.min(speedConfig.tickInterval, timeframeTick);

    // Price ticks (also drive candle transitions)
    tickIntervalRef.current = window.setInterval(() => {
      if (engineIdRef.current !== currentEngineId) return;
      updatePriceTick();
    }, effectiveTickInterval);

    // High-frequency countdown update for smooth timer display
    countdownIntervalRef.current = window.setInterval(() => {
      if (engineIdRef.current !== currentEngineId) return;
      updateCountdown();
    }, 100); // 100ms for accurate countdown

    setIsEngineRunning(true);
    console.log(`[CandleEngine] Started for ${symbol} @ ${timeframe}s, tick: ${effectiveTickInterval}ms`);
  }, [isEngineRunning, clearAllIntervals, initializeCandles, updatePriceTick, updateCountdown, speedConfig.tickInterval, timeframe, symbol]);

  // === STOP ENGINE ===
  const stopEngine = useCallback(() => {
    clearAllIntervals();
    engineIdRef.current += 1;
    setIsEngineRunning(false);
  }, [clearAllIntervals]);

  // === RESET CANDLES ===
  const resetCandles = useCallback(() => {
    stopEngine();
    isInitializedRef.current = false;
    setCandles([]);
    setCurrentCandle(null);
    currentCandleRef.current = null;
    candlesRef.current = [];
    setCandleTimeRemaining(timeframe);
    setCandleProgress(0);

    setTimeout(() => {
      if (!effectiveCanUseBinance && enabled) {
        initializeCandles();
        startEngine();
      }
    }, 50);
  }, [stopEngine, timeframe, effectiveCanUseBinance, enabled, initializeCandles, startEngine]);

  // === HANDLE SYMBOL/TIMEFRAME CHANGE ===
  useEffect(() => {
    const symbolChanged = symbolRef.current !== symbol;
    const timeframeChanged = timeframeRef.current !== timeframe;

    if (symbolChanged || timeframeChanged) {
      console.log(`[CandleEngine] Change: symbol=${symbolChanged}, timeframe=${timeframeChanged}`);

      // Preserve price for continuity on timeframe change only
      const preservedPrice = !symbolChanged && timeframeChanged && lastPriceRef.current > 0
        ? lastPriceRef.current : undefined;

      if (symbolChanged) {
        otcPriceStore.clearPrice(symbolRef.current);
      }

      symbolRef.current = symbol;
      timeframeRef.current = timeframe;
      engineIdRef.current += 1;

      stopEngine();
      isInitializedRef.current = false;
      setCandles([]);
      setCurrentCandle(null);
      currentCandleRef.current = null;
      candlesRef.current = [];
      setCandleTimeRemaining(timeframe);
      setCandleProgress(0);
      setHasMoreCandles(true);
      loadingMoreRef.current = false;

      // Only reset price refs on symbol change, preserve on timeframe change
      if (symbolChanged) {
        lastPriceRef.current = 0;
        previousPriceRef.current = 0;
        momentumRef.current = 0;
        trendStrengthRef.current = 0;
      }
      currentCandleStartRef.current = 0;

      if (!effectiveCanUseBinance && enabled) {
        setTimeout(() => {
          if (symbolRef.current === symbol && timeframeRef.current === timeframe) {
            initializeCandles(preservedPrice);
            setTimeout(() => startEngine(), 50);
          }
        }, 50);
      }
    }
  }, [symbol, timeframe, effectiveCanUseBinance, enabled, stopEngine, initializeCandles, startEngine]);

  // === START ENGINE FOR OTC/FOREX/SIMULATED ===
  useEffect(() => {
    if (effectiveCanUseBinance || !enabled) {
      stopEngine();
      return;
    }

    if (!isInitializedRef.current) {
      initializeCandles();
    }

    const startTimeout = setTimeout(() => {
      if (!isEngineRunning && isInitializedRef.current) {
        startEngine();
      }
    }, 100);

    return () => {
      clearTimeout(startTimeout);
      stopEngine();
    };
  }, [effectiveCanUseBinance, enabled, symbol, timeframe]);

  // === ENSURE ENGINE RUNS WHEN CANDLES ARE READY ===
  useEffect(() => {
    if (effectiveCanUseBinance || !enabled) return;
    if (candles.length > 0 && !isEngineRunning) {
      startEngine();
    }
  }, [candles.length, isEngineRunning, effectiveCanUseBinance, enabled, startEngine]);

  // === SYNC EXTERNAL PRICE ===
  useEffect(() => {
    if (effectiveCanUseBinance || currentPrice <= 0) return;
    const priceDiff = Math.abs(currentPrice - lastPriceRef.current) / lastPriceRef.current;
    if (priceDiff > 0.001) {
      const direction = currentPrice > lastPriceRef.current ? 'up' :
                       currentPrice < lastPriceRef.current ? 'down' : 'neutral';
      setPriceDirection(direction);
      setLastTickTime(getServerTime());
      previousPriceRef.current = lastPriceRef.current;
      lastPriceRef.current = currentPrice;

      setCurrentCandle(prev => {
        if (!prev) return null;
        const updated = {
          ...prev,
          high: Math.max(prev.high, currentPrice),
          low: Math.min(prev.low, currentPrice),
          close: currentPrice,
        };
        currentCandleRef.current = updated;
        return updated;
      });
    }
  }, [currentPrice, effectiveCanUseBinance]);

  // === COUNTDOWN FOR BINANCE CANDLES ===
  const binanceCandleTimeRef = useRef<number>(0);
  useEffect(() => {
    if (!effectiveCanUseBinance || !binanceCurrentCandle) return;
    binanceCandleTimeRef.current = binanceCurrentCandle.time;
  }, [effectiveCanUseBinance, binanceCurrentCandle]);

  useEffect(() => {
    if (!effectiveCanUseBinance || !binanceCandleTimeRef.current) return;

    const interval = setInterval(() => {
      const candleStart = binanceCandleTimeRef.current;
      if (!candleStart) return;
      const now = Date.now();
      const candleEndTime = candleStart + timeframe * 1000;
      const remaining = Math.max(0, (candleEndTime - now) / 1000);
      const elapsed = (now - candleStart) / 1000;
      const progress = Math.min(100, (elapsed / timeframe) * 100);
      setCandleTimeRemaining(Math.ceil(remaining));
      setCandleProgress(progress);
    }, 200);
    return () => clearInterval(interval);
  }, [effectiveCanUseBinance, timeframe]);

  // === CLEANUP ===
  useEffect(() => {
    return () => {
      clearAllIntervals();
      engineIdRef.current += 1;
      otcPriceStore.clearPrice(symbol);
    };
  }, [clearAllIntervals, symbol]);

  // === LOAD MORE CANDLES (infinite scroll) ===
  const loadMoreCandles = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreCandles) return;
    if (effectiveCanUseBinance) return; // Binance has its own history

    const currentCandles = candlesRef.current;
    if (currentCandles.length === 0) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);

    try {
      const oldestCandleTime = currentCandles[0].time;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      const response = await fetch(`${supabaseUrl}/functions/v1/otc-price-engine`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': anonKey,
        },
        body: JSON.stringify({
          mode: 'candles',
          symbol,
          timeframe,
          count: 200,
          before: oldestCandleTime,
        }),
      });

      if (!response.ok) throw new Error('Failed to fetch older candles');

      const data = await response.json();
      const olderCandles: Candle[] = data.candles || [];

      if (olderCandles.length === 0) {
        setHasMoreCandles(false);
      } else {
        // Filter out any duplicates and prepend
        const existingTimes = new Set(currentCandles.map(c => c.time));
        const uniqueOlder = olderCandles.filter(c => !existingTimes.has(c.time));

        if (uniqueOlder.length > 0) {
          setCandles(prev => [...uniqueOlder, ...prev]);
        }

        if (olderCandles.length < 200) {
          setHasMoreCandles(false);
        }
      }
    } catch (err) {
      console.error('[CandleEngine] Failed to load more candles:', err);
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [symbol, timeframe, hasMoreCandles, effectiveCanUseBinance]);

  // === RETURN ===
  const finalCandles = effectiveCanUseBinance ? binanceCandles : candles;
  const finalCurrentCandle = effectiveCanUseBinance ? binanceCurrentCandle : currentCandle;
  const isLoading = effectiveCanUseBinance ? binanceLoading : !isInitializedRef.current && candles.length === 0;

  return {
    candles: finalCandles,
    currentCandle: finalCurrentCandle,
    candleTimeRemaining,
    candleProgress,
    priceDirection,
    lastTickTime,
    isLoading,
    isLiveData: effectiveCanUseBinance && isRealData,
    dataSource,
    isConnected: effectiveCanUseBinance ? isConnected : isEngineRunning,
    marketSpeed,
    resetCandles,
    loadMoreCandles,
    cancelLoadMore: useCallback(() => {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }, []),
    isLoadingMore,
    hasMoreCandles,
  };
}

export { supportsRealKlines, supportsRealTimeframe, toBinanceInterval };
