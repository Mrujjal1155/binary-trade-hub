import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useBinanceKlines, supportsRealKlines, supportsRealTimeframe, toBinanceInterval, Candle } from './useBinanceKlines';
import { isForexSymbol } from './useForexRates';
import { isOTCSymbol } from './useOTCMarketPrices';
import { useOTCSettings, MARKET_SPEED_CONFIGS, MarketSpeed } from './useOTCSettings';
import { otcPriceStore } from '@/stores/otcPriceStore';
import { getServerTime } from './useServerTimeSync';
import {
  getAlignedCandleStart,
  generateHistoricalCandles,
  computeCurrentCandleState,
  FALLBACK_PRICES,
} from '@/utils/deterministicPriceReplay';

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

// Tick rate per timeframe (ms between UI updates)
const TIMEFRAME_TICK_RATE: Record<TimeframeValue, number> = {
  5: 150, 15: 200, 30: 250, 60: 300, 300: 400, 900: 500,
};

/**
 * Unified Candle Engine - Fully Deterministic.
 * 
 * All OTC/Forex/Simulated candles are generated using deterministic replay:
 * same symbol + same server time = same exact price on ALL devices.
 * 
 * Historical candles: replayed from FALLBACK_PRICES using seeded PRNG.
 * Current candle: all ticks replayed from candle start to now on every update.
 * This guarantees all clients show identical charts.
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
  const lastCandleStartRef = useRef<number>(0);
  const lastPriceRef = useRef<number>(0);
  const symbolRef = useRef<string>(symbol);
  const timeframeRef = useRef<TimeframeValue>(timeframe);
  const isInitializedRef = useRef(false);
  const engineIdRef = useRef<number>(0);
  const candlesRef = useRef<Candle[]>([]);
  const loadingMoreRef = useRef(false);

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

  const binanceFailed = canUseBinance && !binanceLoading && (!!binanceError || (!isRealData && binanceCandles.length === 0));
  const effectiveCanUseBinance = canUseBinance && !binanceFailed;

  const dataSource = useMemo((): 'binance' | 'forex' | 'otc' | 'simulated' => {
    if (isOTC) return 'otc';
    if (isForex) return 'forex';
    if (effectiveCanUseBinance && isRealData) return 'binance';
    return 'simulated';
  }, [isOTC, isForex, effectiveCanUseBinance, isRealData]);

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

  // === INITIALIZE CANDLES (fully deterministic) ===
  const initializeCandles = useCallback(() => {
    const now = getServerTime();
    const historicalCandlesData = generateHistoricalCandles(symbol, now, timeframe, volatility, 500);

    const historicalCandles: Candle[] = historicalCandlesData.map(c => ({
      time: c.time,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    setCandles(historicalCandles);
    candlesRef.current = historicalCandles;

    // Compute current candle state deterministically
    const state = computeCurrentCandleState(symbol, now, timeframe, volatility, marketSpeed);
    lastCandleStartRef.current = state.candleStart;
    lastPriceRef.current = state.price;

    otcPriceStore.setPrice(symbol, state.price);

    const newCurrentCandle: Candle = {
      time: state.candleStart,
      open: state.open,
      high: state.high,
      low: state.low,
      close: state.close,
    };
    setCurrentCandle(newCurrentCandle);

    // Calculate countdown
    const elapsed = (now - state.candleStart) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress((elapsed / timeframe) * 100);

    isInitializedRef.current = true;
  }, [timeframe, volatility, marketSpeed, symbol]);

  // === DETERMINISTIC TICK UPDATE ===
  // On every UI tick, replay the entire current candle from scratch.
  // This guarantees all devices show the same price at the same server time.
  const updateTick = useCallback(() => {
    const now = getServerTime();
    const currentAlignedStart = getAlignedCandleStart(now, timeframe);

    // Check if candle boundary crossed
    if (currentAlignedStart > lastCandleStartRef.current && lastCandleStartRef.current > 0) {
      // Close the previous candle by replaying its final state
      const prevEnd = currentAlignedStart - 1; // 1ms before new candle
      const closedState = computeCurrentCandleState(symbol, prevEnd, timeframe, volatility, marketSpeed);

      const closedCandle: Candle = {
        time: lastCandleStartRef.current,
        open: closedState.open,
        high: closedState.high,
        low: closedState.low,
        close: closedState.close,
      };

      setCandles(prev => {
        const lastCandle = prev[prev.length - 1];
        if (lastCandle && lastCandle.time === closedCandle.time) return prev;
        const updated = [...prev, closedCandle];
        return updated.slice(-999);
      });
    }

    // Compute current state via full replay
    const state = computeCurrentCandleState(symbol, now, timeframe, volatility, marketSpeed);
    lastCandleStartRef.current = state.candleStart;

    // Price direction
    const prevPrice = lastPriceRef.current;
    const direction = state.price > prevPrice ? 'up' :
                     state.price < prevPrice ? 'down' : 'neutral';
    lastPriceRef.current = state.price;

    setPriceDirection(direction);
    setLastTickTime(now);
    otcPriceStore.setPrice(symbol, state.price);

    setCurrentCandle({
      time: state.candleStart,
      open: state.open,
      high: state.high,
      low: state.low,
      close: state.close,
    });

    // Update countdown
    const elapsed = (now - state.candleStart) / 1000;
    const remaining = Math.max(0, timeframe - elapsed);
    setCandleTimeRemaining(Math.ceil(remaining));
    setCandleProgress(Math.min(100, (elapsed / timeframe) * 100));
  }, [symbol, timeframe, volatility, marketSpeed]);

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
    updateTick();

    const timeframeTick = TIMEFRAME_TICK_RATE[timeframe] || 300;
    const effectiveTickInterval = Math.min(speedConfig.tickInterval, timeframeTick);

    // Price ticks via deterministic replay
    tickIntervalRef.current = window.setInterval(() => {
      if (engineIdRef.current !== currentEngineId) return;
      updateTick();
    }, effectiveTickInterval);

    // High-frequency countdown update
    countdownIntervalRef.current = window.setInterval(() => {
      if (engineIdRef.current !== currentEngineId) return;
      const now = getServerTime();
      const currentAlignedStart = getAlignedCandleStart(now, timeframe);
      const elapsed = (now - currentAlignedStart) / 1000;
      const remaining = Math.max(0, timeframe - elapsed);
      setCandleTimeRemaining(Math.ceil(remaining));
      setCandleProgress(Math.min(100, (elapsed / timeframe) * 100));
    }, 100);

    setIsEngineRunning(true);
    console.log(`[CandleEngine] Started deterministic engine for ${symbol} @ ${timeframe}s`);
  }, [isEngineRunning, clearAllIntervals, initializeCandles, updateTick, speedConfig.tickInterval, timeframe, symbol]);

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
      candlesRef.current = [];
      setCandleTimeRemaining(timeframe);
      setCandleProgress(0);
      setHasMoreCandles(true);
      loadingMoreRef.current = false;
      lastPriceRef.current = 0;
      lastCandleStartRef.current = 0;

      if (!effectiveCanUseBinance && enabled) {
        setTimeout(() => {
          if (symbolRef.current === symbol && timeframeRef.current === timeframe) {
            initializeCandles();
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

  // === SYNC EXTERNAL PRICE (for live forex/crypto via WebSocket) ===
  useEffect(() => {
    if (effectiveCanUseBinance || currentPrice <= 0) return;
    // For OTC/simulated, we DON'T sync external prices - deterministic replay handles it
    if (isOTC || (!isForex && !canUseBinance)) return;
    
    const priceDiff = Math.abs(currentPrice - lastPriceRef.current) / lastPriceRef.current;
    if (priceDiff > 0.001) {
      const direction = currentPrice > lastPriceRef.current ? 'up' :
                       currentPrice < lastPriceRef.current ? 'down' : 'neutral';
      setPriceDirection(direction);
      setLastTickTime(getServerTime());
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
  }, [currentPrice, effectiveCanUseBinance, isOTC, isForex, canUseBinance]);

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

  // === LOAD MORE CANDLES (deterministic - matches server) ===
  const loadMoreCandles = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreCandles) return;
    if (effectiveCanUseBinance) return;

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

  // CRITICAL: Store the chart's display price in otcPriceStore for ALL market types
  // This ensures trade entry price always matches what the user sees on the chart
  useEffect(() => {
    const displayPrice = finalCurrentCandle?.close;
    if (displayPrice && displayPrice > 0) {
      otcPriceStore.setPrice(symbol, displayPrice);
    }
  }, [finalCurrentCandle?.close, symbol]);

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
