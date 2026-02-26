import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Candle } from './useBinanceKlines';
import { otcPriceStore } from '@/stores/otcPriceStore';
import { isOTCSymbol } from './useOTCMarketPrices';
import { isForexSymbol } from './useForexRates';
import { getServerTime } from './useServerTimeSync';

export type { Candle };

export type TimeframeValue = 5 | 10 | 30 | 60 | 300 | 900 | 3600;

interface ServerCandleConfig {
  symbol: string;
  currentPrice: number;
  timeframe: TimeframeValue;
  enabled?: boolean;
}

interface ServerCandleReturn {
  candles: Candle[];
  currentCandle: Candle | null;
  candleTimeRemaining: number;
  candleProgress: number;
  priceDirection: 'up' | 'down' | 'neutral';
  lastTickTime: number;
  isLoading: boolean;
  isConnected: boolean;
  serverTime: number;
  dataSource: 'binance' | 'forex' | 'otc' | 'simulated';
  resetCandles: () => void;
  loadMoreCandles: () => Promise<void>;
  cancelLoadMore: () => void;
  isLoadingMore: boolean;
  hasMoreCandles: boolean;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const initRequestCache = new Map<string, Promise<{ serverTime?: number; candles?: Array<{ t: number; o: string; h: string; l: string; c: string; v?: string; closed?: boolean }> }>>();

async function callCandleServer(body: Record<string, unknown>) {
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/candle-server`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_KEY,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`candle-server error ${resp.status}: ${text}`);
  }
  return resp.json();
}

async function initServerCandlesContext(symbol: string, timeframe: TimeframeValue, marketType: 'REAL' | 'OTC') {
  const key = `${symbol}|${timeframe}|${marketType}`;
  const cached = initRequestCache.get(key);
  if (cached) return cached;

  const request = (async () => {
    await callCandleServer({
      mode: 'backfill',
      symbol,
      timeframe,
      marketType,
      limit: 200,
    });

    return callCandleServer({
      mode: 'history',
      symbol,
      timeframe,
      marketType,
      limit: 500,
    });
  })().finally(() => {
    initRequestCache.delete(key);
  });

  initRequestCache.set(key, request);
  return request;
}

function parseServerCandle(row: { t: number; o: string; h: string; l: string; c: string; v?: string; closed?: boolean }): Candle {
  return {
    time: row.t,
    open: parseFloat(row.o),
    high: parseFloat(row.h),
    low: parseFloat(row.l),
    close: parseFloat(row.c),
    volume: row.v ? parseFloat(row.v) : undefined,
  };
}

function getMarketType(symbol: string): 'REAL' | 'OTC' {
  if (isOTCSymbol(symbol) || isForexSymbol(symbol)) return 'OTC';
  return 'REAL';
}

function getDataSource(symbol: string): 'binance' | 'forex' | 'otc' | 'simulated' {
  if (isOTCSymbol(symbol)) return 'otc';
  if (isForexSymbol(symbol)) return 'forex';
  return 'binance';
}

/**
 * Hook that consumes server-authoritative candles.
 * - On mount: triggers backfill + reads history from DB
 * - Polls tick endpoint every 2s for live updates
 * - Subscribes to Supabase Realtime for cross-user sync
 * - NEVER computes candles locally
 * - Provides candleTimeRemaining / candleProgress for UI countdown
 */
export function useServerCandles({
  symbol,
  currentPrice,
  timeframe,
  enabled = true,
}: ServerCandleConfig): ServerCandleReturn {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [serverTime, setServerTime] = useState(Date.now());
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreCandles, setHasMoreCandles] = useState(true);
  const [candleTimeRemaining, setCandleTimeRemaining] = useState<number>(timeframe);
  const [candleProgress, setCandleProgress] = useState<number>(0);
  const [priceDirection, setPriceDirection] = useState<'up' | 'down' | 'neutral'>('neutral');
  const [lastTickTime, setLastTickTime] = useState<number>(Date.now());

  const tickIntervalRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const symbolRef = useRef(symbol);
  const timeframeRef = useRef(timeframe);
  const candlesRef = useRef<Candle[]>([]);
  const loadingMoreRef = useRef(false);
  const [isBackfilled, setIsBackfilled] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const lastPriceRef = useRef<number>(0);

  const marketType = useMemo(() => getMarketType(symbol), [symbol]);
  const dataSource = useMemo(() => getDataSource(symbol), [symbol]);
  const tfStr = useMemo(() => `${timeframe}s`, [timeframe]);

  useEffect(() => { candlesRef.current = candles; }, [candles]);

  // ===== COUNTDOWN TIMER =====
  useEffect(() => {
    if (!currentCandle || !enabled) return;

    const updateCountdown = () => {
      const now = getServerTime();
      const candleStart = currentCandle.time;
      const elapsed = (now - candleStart) / 1000;
      const remaining = Math.max(0, timeframe - elapsed);
      setCandleTimeRemaining(Math.ceil(remaining));
      setCandleProgress(Math.min(100, (elapsed / timeframe) * 100));
    };

    updateCountdown();
    countdownIntervalRef.current = window.setInterval(updateCountdown, 100);

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [currentCandle?.time, timeframe, enabled]);

  // ===== BACKFILL + INITIAL LOAD =====
  useEffect(() => {
    if (!enabled || !symbol) return;

    let cancelled = false;

    symbolRef.current = symbol;
    timeframeRef.current = timeframe;

    setCandles([]);
    setCurrentCandle(null);
    candlesRef.current = [];
    setIsLoading(true);
    setHasMoreCandles(true);
    setIsBackfilled(false);
    lastPriceRef.current = 0;

    (async () => {
      try {
        const historyData = await initServerCandlesContext(symbol, timeframe, marketType);
        if (cancelled) return;

        const serverCandles = (historyData.candles || []).map(parseServerCandle);

        // Separate closed candles from current
        const closedCandles = serverCandles.filter((_: Candle, i: number) => i < serverCandles.length - 1);
        const lastCandle = serverCandles.length > 0 ? serverCandles[serverCandles.length - 1] : null;

        setCandles(closedCandles);
        candlesRef.current = closedCandles;
        setCurrentCandle(lastCandle);
        setServerTime(historyData.serverTime || Date.now());
        setIsLoading(false);
        setIsConnected(true);
        setIsBackfilled(true);

        // Store price for trade entry
        if (lastCandle) {
          otcPriceStore.setPrice(symbol, lastCandle.close);
          lastPriceRef.current = lastCandle.close;
        }
      } catch (err) {
        if (cancelled) return;
        console.error('[ServerCandles] Backfill/history error:', err);
        setIsLoading(false);
        setIsConnected(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [symbol, timeframe, marketType, enabled, reloadToken]);

  // ===== LIVE TICK POLLING =====
  const tickFailCountRef = useRef(0);
  const tickInFlightRef = useRef(false);
  const tickMountedRef = useRef(false);
  
  useEffect(() => {
    if (!enabled || !symbol || !isBackfilled) return;
    
    // Prevent React StrictMode double-mount from creating duplicate intervals
    if (tickMountedRef.current) return;
    tickMountedRef.current = true;

    const pollTick = async () => {
      // Prevent overlapping requests
      if (tickInFlightRef.current) return;
      tickInFlightRef.current = true;
      
      try {
        const data = await callCandleServer({
          mode: 'tick',
          symbol,
          timeframe,
          marketType,
        });

        tickFailCountRef.current = 0; // Reset on success

        if (data.t) {
          const tickCandle = parseServerCandle(data);
          setServerTime(data.serverTime || Date.now());

          // Update price store
          otcPriceStore.setPrice(symbol, tickCandle.close);

          // Price direction
          const prevPrice = lastPriceRef.current;
          if (prevPrice > 0) {
            const dir = tickCandle.close > prevPrice ? 'up' :
                        tickCandle.close < prevPrice ? 'down' : 'neutral';
            setPriceDirection(dir);
          }
          lastPriceRef.current = tickCandle.close;
          setLastTickTime(Date.now());

          // Check candle transition
          setCurrentCandle(prev => {
            if (prev && tickCandle.time > prev.time) {
              // New candle started, push previous to history
              setCandles(prevCandles => {
                const updated = [...prevCandles, prev];
                return updated.slice(-999);
              });
            }
            return tickCandle;
          });

          setIsConnected(true);
        }
      } catch (err) {
        tickFailCountRef.current++;
        console.error(`[ServerCandles] Tick error (attempt ${tickFailCountRef.current}):`, err);
        setIsConnected(false);
        
        // After 5 consecutive failures, try re-backfilling
        if (tickFailCountRef.current >= 5) {
          console.warn('[ServerCandles] Too many tick failures, triggering re-backfill');
          tickFailCountRef.current = 0;
          setReloadToken(prev => prev + 1);
        }
      } finally {
        tickInFlightRef.current = false;
      }
    };

    // Poll every 2 seconds
    pollTick();
    tickIntervalRef.current = window.setInterval(pollTick, 2000);

    return () => {
      tickMountedRef.current = false;
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    };
  }, [symbol, timeframe, marketType, enabled, isBackfilled]);

  // ===== REALTIME SUBSCRIPTION =====
  useEffect(() => {
    if (!enabled || !symbol) return;

    const channel = supabase
      .channel(`candles:${symbol}:${tfStr}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'candles',
          filter: `symbol=eq.${symbol}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object') {
            const row = payload.new as { t: number; o: string; h: string; l: string; c: string; v: string; closed: boolean; timeframe: string };
            if (row.timeframe !== tfStr) return;

            const candle = parseServerCandle(row);
            
            if (row.closed) {
              // Closed candle - add to history
              setCandles(prev => {
                const exists = prev.some(c => c.time === candle.time);
                if (exists) {
                  return prev.map(c => c.time === candle.time ? candle : c);
                }
                const updated = [...prev, candle];
                return updated.slice(-999);
              });
            } else {
              // Current candle update
              setCurrentCandle(prev => {
                if (prev && candle.time > prev.time) {
                  setCandles(prevCandles => {
                    const updated = [...prevCandles, prev];
                    return updated.slice(-999);
                  });
                }
                return candle;
              });
              otcPriceStore.setPrice(symbol, candle.close);

              // Price direction from realtime
              const prevPrice = lastPriceRef.current;
              if (prevPrice > 0) {
                const dir = candle.close > prevPrice ? 'up' :
                            candle.close < prevPrice ? 'down' : 'neutral';
                setPriceDirection(dir);
              }
              lastPriceRef.current = candle.close;
              setLastTickTime(Date.now());
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [symbol, tfStr, enabled]);

  // ===== RESET CANDLES =====
  const resetCandles = useCallback(() => {
    setCandles([]);
    setCurrentCandle(null);
    candlesRef.current = [];
    lastPriceRef.current = 0;
    setCandleTimeRemaining(timeframe);
    setCandleProgress(0);
    setHasMoreCandles(true);
    setIsBackfilled(false);
    setReloadToken(prev => prev + 1);
  }, [timeframe]);

  // ===== LOAD MORE =====
  const loadMoreCandles = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreCandles) return;
    const currentCandles = candlesRef.current;
    if (currentCandles.length === 0) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);

    try {
      const oldestT = currentCandles[0].time;
      
      // First try DB
      let data = await callCandleServer({
        mode: 'history',
        symbol,
        timeframe,
        marketType,
        limit: 200,
        before: oldestT,
      });

      let olderCandles = (data.candles || []).map(parseServerCandle);

      // If not enough in DB, trigger backfill for older range via OTC engine
      if (olderCandles.length < 50) {
        try {
          const resp = await fetch(`${SUPABASE_URL}/functions/v1/otc-price-engine`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
            body: JSON.stringify({
              mode: 'candles',
              symbol,
              timeframe,
              count: 200,
              before: oldestT,
            }),
          });
          if (resp.ok) {
            const fallbackData = await resp.json();
            const fallbackCandles: Candle[] = (fallbackData.candles || []).map((c: { time: number; open: number; high: number; low: number; close: number }) => ({
              time: c.time, open: c.open, high: c.high, low: c.low, close: c.close,
            }));
            if (fallbackCandles.length > olderCandles.length) {
              olderCandles = fallbackCandles;
            }
          }
        } catch { /* ignore fallback errors */ }
      }

      if (olderCandles.length === 0) {
        setHasMoreCandles(false);
      } else {
        const existingTimes = new Set(currentCandles.map(c => c.time));
        const unique = olderCandles.filter(c => !existingTimes.has(c.time));
        if (unique.length > 0) {
          setCandles(prev => [...unique, ...prev]);
        }
        if (olderCandles.length < 200) {
          setHasMoreCandles(false);
        }
      }
    } catch (err) {
      console.error('[ServerCandles] Load more error:', err);
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [symbol, timeframe, marketType, hasMoreCandles]);

  const cancelLoadMore = useCallback(() => {
    loadingMoreRef.current = false;
    setIsLoadingMore(false);
    setHasMoreCandles(false); // Prevent re-triggering
  }, []);

  // ===== CLEANUP =====
  useEffect(() => {
    return () => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      otcPriceStore.clearPrice(symbol);
    };
  }, [symbol]);

  return {
    candles,
    currentCandle,
    isLoading,
    isConnected,
    serverTime,
    candleTimeRemaining,
    candleProgress,
    priceDirection,
    lastTickTime,
    dataSource,
    resetCandles,
    loadMoreCandles,
    cancelLoadMore,
    isLoadingMore,
    hasMoreCandles,
  };
}
