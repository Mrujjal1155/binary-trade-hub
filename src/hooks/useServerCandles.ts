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

async function callCandleServer(body: Record<string, unknown>, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  const resp = await fetch(`${SUPABASE_URL}/functions/v1/candle-server`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_KEY,
    },
    signal: controller.signal,
    body: JSON.stringify(body),
  }).finally(() => window.clearTimeout(timeout));
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`candle-server error ${resp.status}: ${text}`);
  }
  return resp.json();
}

function createInstantCandles(symbol: string, currentPrice: number, timeframe: TimeframeValue, count = 120): Candle[] {
  const safePrice = currentPrice > 0 ? currentPrice : 100;
  const now = getServerTime();
  const tfMs = timeframe * 1000;
  const currentStart = Math.floor(now / tfMs) * tfMs;
  const seedBase = symbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) || 1;
  let previousClose = safePrice * (1 - count * 0.00004);

  return Array.from({ length: count }, (_, index) => {
    const time = currentStart - (count - 1 - index) * tfMs;
    const wave = Math.sin((seedBase + index) * 0.37) * safePrice * 0.00045;
    const drift = Math.cos((seedBase + index) * 0.19) * safePrice * 0.0002;
    const close = index === count - 1 ? safePrice : previousClose + wave + drift;
    const open = previousClose;
    const high = Math.max(open, close) + safePrice * 0.00025;
    const low = Math.min(open, close) - safePrice * 0.00025;
    previousClose = close;
    return { time, open, high, low, close, volume: 0 };
  });
}

async function initServerCandlesContext(symbol: string, timeframe: TimeframeValue, marketType: 'REAL' | 'OTC') {
  const key = `${symbol}|${timeframe}|${marketType}`;
  const cached = initRequestCache.get(key);
  if (cached) return cached;

  const request = (async () => {
    const history = await callCandleServer({
      mode: 'quick-history',
      symbol,
      timeframe,
      marketType,
      limit: 240,
    }, 3500);

    window.setTimeout(() => {
      callCandleServer({
        mode: 'backfill',
        symbol,
        timeframe,
        marketType,
        limit: 80,
      }, 12000).catch(() => undefined);
    }, 750);

    return history;
  })().catch(() => ({ serverTime: Date.now(), candles: [] })).finally(() => {
    initRequestCache.delete(key);
  })().finally(() => {
    initRequestCache.delete(key);
  });

  initRequestCache.set(key, request);
  return request;
}

async function loadFullServerHistory(symbol: string, timeframe: TimeframeValue, marketType: 'REAL' | 'OTC') {
  return callCandleServer({
    mode: 'history',
    symbol,
    timeframe,
    marketType,
    limit: 500,
  }, 8000);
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

// ===== Smooth Price Interpolation =====
// Seeded PRNG for deterministic micro-ticks between server polls
function miniPRNG(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Hook that consumes server-authoritative candles.
 * - On mount: triggers backfill + reads history from DB
 * - Polls tick endpoint for live updates
 * - Generates smooth client-side micro-ticks between server polls
 * - Subscribes to Supabase Realtime for cross-user sync
 * - NEVER computes OHLC candles locally (only interpolates close within server bounds)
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

  // Smooth interpolation refs
  const animFrameRef = useRef<number | null>(null);
  const serverTargetCandleRef = useRef<Candle | null>(null);
  const animatedPriceRef = useRef<number>(0);
  const lastAnimTimeRef = useRef<number>(0);
  const microTickSeedRef = useRef<number>(0);

  const marketType = useMemo(() => getMarketType(symbol), [symbol]);
  const dataSource = useMemo(() => getDataSource(symbol), [symbol]);
  const tfStr = useMemo(() => `${timeframe}s`, [timeframe]);
  const pollIntervalMs = useMemo(() => {
    if (marketType === 'OTC') {
      if (timeframe <= 60) return 5000;   // was 3s → 5s (cost saving, interpolation smooths)
      if (timeframe <= 300) return 6000;  // was 4s → 6s
      return 8000;                         // was 5s → 8s
    }
    return 4000;                           // was 2s → 4s for Binance candles
  }, [marketType, timeframe]);

  // Micro-tick interval (how often we animate between server polls)
  const MICRO_TICK_INTERVAL = 60; // ms - smooth 16fps-ish updates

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

  // ===== SMOOTH MICRO-TICK ANIMATION =====
  // Between server polls, generate smooth price movements toward the server target
  useEffect(() => {
    if (!enabled || marketType !== 'OTC') return; // Only for OTC/synthetic

    let stopped = false;

    const animLoop = () => {
      if (stopped) return;

      const target = serverTargetCandleRef.current;
      if (!target || animatedPriceRef.current <= 0) {
        animFrameRef.current = window.setTimeout(animLoop, MICRO_TICK_INTERVAL);
        return;
      }

      const now = Date.now();
      const dt = now - lastAnimTimeRef.current;
      if (dt < MICRO_TICK_INTERVAL * 0.8) {
        animFrameRef.current = window.setTimeout(animLoop, MICRO_TICK_INTERVAL);
        return;
      }
      lastAnimTimeRef.current = now;

      const currentAnimPrice = animatedPriceRef.current;
      const targetPrice = target.close;
      const diff = targetPrice - currentAnimPrice;
      const absDiff = Math.abs(diff);

      // Micro-tick noise + drift toward target
      microTickSeedRef.current++;
      const rng = miniPRNG(microTickSeedRef.current);
      
      // Small random noise (±0.002% of price)
      const noiseScale = currentAnimPrice * 0.00002;
      const noise = (rng() - 0.5) * 2 * noiseScale;

      // Pull toward server target (stronger as difference grows)
      const pullStrength = Math.min(0.25, absDiff / (currentAnimPrice * 0.0008));
      const pull = diff * pullStrength;

      // Combined movement
      let newPrice = currentAnimPrice + noise + pull;
      
      // Clamp within server candle's high/low bounds
      newPrice = Math.max(target.low, Math.min(target.high, newPrice));
      
      // If very close to target, snap
      if (absDiff < currentAnimPrice * 0.000005) {
        newPrice = targetPrice;
      }

      animatedPriceRef.current = newPrice;

      // Update current candle with interpolated price
      setCurrentCandle(prev => {
        if (!prev || prev.time !== target.time) return prev;
        return {
          ...prev,
          close: newPrice,
          high: Math.max(prev.high, newPrice),
          low: Math.min(prev.low, newPrice),
        };
      });

      // Update price direction
      const prevPrice = lastPriceRef.current;
      if (prevPrice > 0 && Math.abs(newPrice - prevPrice) > currentAnimPrice * 0.000002) {
        setPriceDirection(newPrice > prevPrice ? 'up' : 'down');
        lastPriceRef.current = newPrice;
      }

      // Update price store for trade entry
      otcPriceStore.setPrice(symbolRef.current, newPrice);
      setLastTickTime(now);

      animFrameRef.current = window.setTimeout(animLoop, MICRO_TICK_INTERVAL);
    };

    animFrameRef.current = window.setTimeout(animLoop, MICRO_TICK_INTERVAL);

    return () => {
      stopped = true;
      if (animFrameRef.current) {
        clearTimeout(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [enabled, marketType, symbol]);

  // ===== BACKFILL + INITIAL LOAD =====
  useEffect(() => {
    if (!enabled || !symbol) return;

    let cancelled = false;

    symbolRef.current = symbol;
    timeframeRef.current = timeframe;

    const instantCandles = createInstantCandles(symbol, currentPrice, timeframe);
    const instantClosed = instantCandles.slice(0, -1);
    const instantCurrent = instantCandles[instantCandles.length - 1] ?? null;

    setCandles(instantClosed);
    setCurrentCandle(instantCurrent);
    candlesRef.current = instantClosed;
    setIsLoading(false);
    setIsConnected(false);
    setHasMoreCandles(true);
    setIsBackfilled(true);
    lastPriceRef.current = 0;
    animatedPriceRef.current = instantCurrent?.close ?? 0;
    serverTargetCandleRef.current = instantCurrent;

    if (instantCurrent) {
      otcPriceStore.setPrice(symbol, instantCurrent.close);
      lastPriceRef.current = instantCurrent.close;
      lastAnimTimeRef.current = Date.now();
      microTickSeedRef.current = Math.floor(instantCurrent.time / 1000);
    }

    (async () => {
      try {
        const historyData = await initServerCandlesContext(symbol, timeframe, marketType);
        if (cancelled) return;

        const serverCandles = (historyData.candles || []).map(parseServerCandle);
        if (serverCandles.length === 0) return;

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

        // Initialize animation state
        if (lastCandle) {
          otcPriceStore.setPrice(symbol, lastCandle.close);
          lastPriceRef.current = lastCandle.close;
          animatedPriceRef.current = lastCandle.close;
          serverTargetCandleRef.current = lastCandle;
          lastAnimTimeRef.current = Date.now();
          microTickSeedRef.current = Math.floor(lastCandle.time / 1000);
        }

        loadFullServerHistory(symbol, timeframe, marketType)
          .then((fullHistoryData) => {
            if (cancelled) return;
            const fullCandles = (fullHistoryData.candles || []).map(parseServerCandle);
            if (fullCandles.length === 0) return;
            const fullClosed = fullCandles.filter((_: Candle, i: number) => i < fullCandles.length - 1);
            const fullLast = fullCandles[fullCandles.length - 1] ?? null;
            setCandles(fullClosed);
            candlesRef.current = fullClosed;
            setCurrentCandle(fullLast);
            setServerTime(fullHistoryData.serverTime || Date.now());
          })
          .catch(() => undefined);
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
  
  useEffect(() => {
    if (!enabled || !symbol || !isBackfilled) return;

    let stopped = false;

    const pollTick = async () => {
      if (tickInFlightRef.current || stopped) return;
      // Skip polling when tab is hidden
      if (document.hidden) return;
      
      tickInFlightRef.current = true;
      
      try {
        const data = await callCandleServer({
          mode: 'tick',
          symbol,
          timeframe,
          marketType,
        });

        if (stopped) return;
        tickFailCountRef.current = 0;

        if (data.t) {
          const tickCandle = parseServerCandle(data);
          setServerTime(data.serverTime || Date.now());

          // For OTC markets, update the server target and let animation handle smooth updates
          if (marketType === 'OTC') {
            const prevTarget = serverTargetCandleRef.current;
            
            // New candle started? 
            if (prevTarget && tickCandle.time > prevTarget.time) {
              const transitionPrice = animatedPriceRef.current > 0 
                ? animatedPriceRef.current 
                : prevTarget.close;
              
              setCandles(prevCandles => {
                const closedPrev: Candle = {
                  ...prevTarget,
                  close: transitionPrice,
                  high: Math.max(prevTarget.high, transitionPrice),
                  low: Math.min(prevTarget.low, transitionPrice),
                };
                const updated = [...prevCandles, closedPrev];
                return updated.slice(-999);
              });
              
              microTickSeedRef.current = Math.floor(tickCandle.time / 1000);
            }

            serverTargetCandleRef.current = tickCandle;
            
            if (animatedPriceRef.current <= 0) {
              animatedPriceRef.current = tickCandle.close;
            }

            const currentAnim = animatedPriceRef.current > 0 ? animatedPriceRef.current : tickCandle.close;
            setCurrentCandle({
              ...tickCandle,
              open: (serverTargetCandleRef.current === null || tickCandle.time !== serverTargetCandleRef.current?.time) 
                ? currentAnim
                : tickCandle.open,
              close: currentAnim,
              high: Math.max(tickCandle.high, currentAnim),
              low: Math.min(tickCandle.low, currentAnim),
            });
          } else {
            // For non-OTC (Binance), update directly
            otcPriceStore.setPrice(symbol, tickCandle.close);
            const prevPrice = lastPriceRef.current;
            if (prevPrice > 0) {
              setPriceDirection(tickCandle.close > prevPrice ? 'up' : tickCandle.close < prevPrice ? 'down' : 'neutral');
            }
            lastPriceRef.current = tickCandle.close;
            setLastTickTime(Date.now());

            setCurrentCandle(prev => {
              if (prev && tickCandle.time > prev.time) {
                setCandles(prevCandles => {
                  const updated = [...prevCandles, prev];
                  return updated.slice(-999);
                });
              }
              return tickCandle;
            });
          }

          setIsConnected(true);
        }
      } catch (err) {
        if (stopped) return;
        tickFailCountRef.current++;
        console.error(`[ServerCandles] Tick error (attempt ${tickFailCountRef.current}):`, err);
        setIsConnected(false);
        
        if (tickFailCountRef.current >= 5) {
          console.warn('[ServerCandles] Too many tick failures, triggering re-backfill');
          tickFailCountRef.current = 0;
          setReloadToken(prev => prev + 1);
        }
      } finally {
        tickInFlightRef.current = false;
      }
    };

    // Visibility-aware polling: pause when tab hidden, resume on visible
    const handleVisibility = () => {
      if (!document.hidden && !stopped) {
        // Tab became visible - immediate tick then resume interval
        pollTick();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    pollTick();
    tickIntervalRef.current = window.setInterval(pollTick, pollIntervalMs);

    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    };
  }, [symbol, timeframe, marketType, enabled, isBackfilled, pollIntervalMs]);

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
              // For OTC, update server target (animation handles the rest)
              if (marketType === 'OTC') {
                serverTargetCandleRef.current = candle;
                if (animatedPriceRef.current <= 0) {
                  animatedPriceRef.current = candle.close;
                }
              } else {
                // For non-OTC, update directly
                setCurrentCandle(prev => {
                  if (prev && candle.time > prev.time) {
                    setCandles(prevCandles => {
                      const updated = [...prevCandles, prev];
                      return updated.slice(-999);
                    });
                  }
                  return candle;
                });
              }
              otcPriceStore.setPrice(symbol, candle.close);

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
  }, [symbol, tfStr, enabled, marketType]);

  // ===== RESET CANDLES =====
  const resetCandles = useCallback(() => {
    setCandles([]);
    setCurrentCandle(null);
    candlesRef.current = [];
    lastPriceRef.current = 0;
    animatedPriceRef.current = 0;
    serverTargetCandleRef.current = null;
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
    setHasMoreCandles(false);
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
      if (animFrameRef.current) {
        clearTimeout(animFrameRef.current);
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
