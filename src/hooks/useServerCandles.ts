import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Candle } from './useBinanceKlines';
import { otcPriceStore } from '@/stores/otcPriceStore';

export type { Candle };

interface ServerCandleConfig {
  symbol: string;
  timeframe: number; // seconds
  marketType: 'REAL' | 'OTC';
  enabled?: boolean;
}

interface ServerCandleReturn {
  candles: Candle[];
  currentCandle: Candle | null;
  isLoading: boolean;
  isConnected: boolean;
  serverTime: number;
  loadMoreCandles: () => Promise<void>;
  isLoadingMore: boolean;
  hasMoreCandles: boolean;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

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

/**
 * Hook that consumes server-authoritative candles.
 * - On mount: triggers backfill + reads history from DB
 * - Polls tick endpoint every 2s for live updates
 * - Subscribes to Supabase Realtime for cross-user sync
 * - NEVER computes candles locally
 */
export function useServerCandles({
  symbol,
  timeframe,
  marketType,
  enabled = true,
}: ServerCandleConfig): ServerCandleReturn {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [serverTime, setServerTime] = useState(Date.now());
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreCandles, setHasMoreCandles] = useState(true);

  const tickIntervalRef = useRef<number | null>(null);
  const symbolRef = useRef(symbol);
  const timeframeRef = useRef(timeframe);
  const marketTypeRef = useRef(marketType);
  const candlesRef = useRef<Candle[]>([]);
  const loadingMoreRef = useRef(false);
  const backfilledRef = useRef(false);

  const tfStr = useMemo(() => `${timeframe}s`, [timeframe]);

  useEffect(() => { candlesRef.current = candles; }, [candles]);

  // ===== BACKFILL + INITIAL LOAD =====
  useEffect(() => {
    if (!enabled || !symbol) return;

    const isNewContext = symbolRef.current !== symbol || 
                         timeframeRef.current !== timeframe ||
                         marketTypeRef.current !== marketType;
    
    symbolRef.current = symbol;
    timeframeRef.current = timeframe;
    marketTypeRef.current = marketType;

    if (isNewContext || !backfilledRef.current) {
      setCandles([]);
      setCurrentCandle(null);
      candlesRef.current = [];
      setIsLoading(true);
      setHasMoreCandles(true);
      backfilledRef.current = false;

      // Trigger backfill on server, then read history
      (async () => {
        try {
          // Step 1: Trigger server to backfill candles into DB
          await callCandleServer({
            mode: 'backfill',
            symbol,
            timeframe,
            marketType,
            limit: 200,
          });

          // Step 2: Read candles from DB
          const historyData = await callCandleServer({
            mode: 'history',
            symbol,
            timeframe,
            marketType,
            limit: 500,
          });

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
          backfilledRef.current = true;

          // Store price for trade entry
          if (lastCandle) {
            otcPriceStore.setPrice(symbol, lastCandle.close);
          }
        } catch (err) {
          console.error('[ServerCandles] Backfill/history error:', err);
          setIsLoading(false);
        }
      })();
    }
  }, [symbol, timeframe, marketType, enabled]);

  // ===== LIVE TICK POLLING =====
  useEffect(() => {
    if (!enabled || !symbol || !backfilledRef.current) return;

    const pollTick = async () => {
      try {
        const data = await callCandleServer({
          mode: 'tick',
          symbol,
          timeframe,
          marketType,
        });

        if (data.t) {
          const tickCandle = parseServerCandle(data);
          setServerTime(data.serverTime || Date.now());

          // Update price store
          otcPriceStore.setPrice(symbol, tickCandle.close);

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
        console.error('[ServerCandles] Tick error:', err);
        setIsConnected(false);
      }
    };

    // Poll every 2 seconds
    pollTick();
    tickIntervalRef.current = window.setInterval(pollTick, 2000);

    return () => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    };
  }, [symbol, timeframe, marketType, enabled]);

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
                  // New candle, push old to history
                  setCandles(prevCandles => {
                    const updated = [...prevCandles, prev];
                    return updated.slice(-999);
                  });
                }
                return candle;
              });
              otcPriceStore.setPrice(symbol, candle.close);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [symbol, tfStr, enabled]);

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

      // If not enough in DB, trigger backfill for older range
      if (olderCandles.length < 50) {
        // For OTC, use the otc-price-engine's candles mode as fallback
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

  // ===== CLEANUP =====
  useEffect(() => {
    return () => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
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
    loadMoreCandles,
    isLoadingMore,
    hasMoreCandles,
  };
}
