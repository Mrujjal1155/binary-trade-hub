import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

// ============ PRNG (identical to otc-price-engine) ============
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createSeededRandom(key: string): () => number {
  return mulberry32(hashString(key));
}

function createCandleRandom(symbol: string, candleTimeMs: number): () => number {
  return createSeededRandom(`${symbol}:${candleTimeMs}`);
}

function createTickRandom(symbol: string, timestampMs: number, intervalMs: number): () => number {
  const roundedTime = Math.floor(timestampMs / intervalMs) * intervalMs;
  return createSeededRandom(`tick:${symbol}:${roundedTime}`);
}

// ============ OTC Price Generation ============
const VOLATILITY_SETTINGS: Record<string, { min: number; max: number }> = {
  low: { min: -0.10, max: 0.10 },
  medium: { min: -0.25, max: 0.25 },
  high: { min: -0.50, max: 0.50 },
};

const TIMEFRAME_VOLATILITY: Record<number, number> = {
  5: 0.45, 10: 0.65, 30: 0.9, 60: 1.0, 300: 1.3, 900: 1.6, 3600: 2.0,
};

const FALLBACK_PRICES: Record<string, number> = {
  'OTC-EUR/USD': 1.0850, 'OTC-GBP/USD': 1.2650, 'OTC-USD/JPY': 149.50,
  'OTC-BTC/USD': 67000, 'OTC-ETH/USD': 3500, 'OTC-GOLD': 2050,
  'EUR/USD': 1.0850, 'GBP/USD': 1.2650, 'USD/JPY': 149.50,
  'AUD/USD': 0.6550, 'BTC/USDT': 67000, 'ETH/USDT': 3500,
};

// ============ Dynamic Base Price Cache ============
const basePriceCache: Map<string, { price: number; fetchedAt: number }> = new Map();

async function getBasePrice(symbol: string): Promise<number> {
  // Check cache first (valid for 60 seconds)
  const cached = basePriceCache.get(symbol);
  if (cached && (Date.now() - cached.fetchedAt) < 60000) {
    return cached.price;
  }

  // Check hardcoded fallbacks
  if (FALLBACK_PRICES[symbol]) {
    return FALLBACK_PRICES[symbol];
  }

  // Query the markets table for the current_price
  try {
    const sb = getSupabase();
    const { data } = await sb
      .from('markets')
      .select('current_price')
      .eq('symbol', symbol)
      .maybeSingle();
    
    if (data?.current_price && data.current_price > 0) {
      const price = Number(data.current_price);
      basePriceCache.set(symbol, { price, fetchedAt: Date.now() });
      return price;
    }
  } catch (e) {
    console.error(`Failed to fetch base price for ${symbol}:`, e);
  }

  // Ultimate fallback
  return 100;
}

const SPEED_CONFIGS: Record<string, { tickInterval: number; volatility: number }> = {
  slow: { tickInterval: 700, volatility: 0.05 },
  normal: { tickInterval: 500, volatility: 0.15 },
  fast: { tickInterval: 300, volatility: 0.30 },
};

function getAlignedCandleStart(timestampMs: number, timeframeSec: number): number {
  const tfMs = timeframeSec * 1000;
  return Math.floor(timestampMs / tfMs) * tfMs;
}

function clampPercentChange(percentChange: number, maxAbsPercent: number): number {
  return Math.max(-maxAbsPercent, Math.min(maxAbsPercent, percentChange));
}

function getEffectiveMaxMovementPercent(maxCandleMovement: number, timeframeSec: number): number {
  const tfMultiplier = TIMEFRAME_VOLATILITY[timeframeSec] || 1.0;
  return Math.max(0.03, maxCandleMovement * tfMultiplier);
}

function generateCandleOHLC(
  open: number,
  vol = 'medium',
  tf = 60,
  maxCandleMovement = 0.15,
  rng: () => number = Math.random
) {
  const settings = VOLATILITY_SETTINGS[vol] || VOLATILITY_SETTINGS.medium;
  const tfMultiplier = TIMEFRAME_VOLATILITY[tf] || 1.0;
  const scaledMin = settings.min * tfMultiplier;
  const scaledMax = settings.max * tfMultiplier;
  const rawPercentChange = scaledMin + rng() * (scaledMax - scaledMin);
  const movementCapPercent = getEffectiveMaxMovementPercent(maxCandleMovement, tf);
  const percentChange = clampPercentChange(rawPercentChange, movementCapPercent);
  const close = open * (1 + percentChange / 100);

  const range = Math.abs(close - open);
  const wickMultiplier = (0.3 + rng() * 0.5) * tfMultiplier;
  const upperBias = rng();
  const lowerBias = 1 - upperBias;
  const upperWick = range * wickMultiplier * upperBias + (open * 0.0002 * tfMultiplier);
  const lowerWick = range * wickMultiplier * lowerBias + (open * 0.0002 * tfMultiplier);

  const wickCapFactor = 1.25;
  const maxAllowedHigh = open * (1 + (movementCapPercent * wickCapFactor) / 100);
  const minAllowedLow = open * (1 - (movementCapPercent * wickCapFactor) / 100);

  const unclampedHigh = Math.max(open, close) + upperWick;
  const unclampedLow = Math.min(open, close) - lowerWick;

  const high = Math.min(maxAllowedHigh, unclampedHigh);
  const low = Math.max(minAllowedLow, unclampedLow);

  return { open, high, low, close };
}

function replayToOpen(
  symbol: string,
  targetCandleStart: number,
  timeframe: number,
  volatility: string,
  maxCandleMovement: number,
  replayCount = 200,
  basePrice = 100
): number {
  const tfMs = timeframe * 1000;
  const initRng = createCandleRandom(symbol, targetCandleStart - ((replayCount + 1) * tfMs));
  let price = basePrice * (0.997 + initRng() * 0.006);

  for (let i = replayCount; i >= 1; i--) {
    const candleTime = targetCandleStart - (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, volatility, timeframe, maxCandleMovement, candleRng);
    price = ohlc.close;
  }
  return price;
}

function generateOTCHistoricalCandles(
  symbol: string,
  serverTimeMs: number,
  timeframe: number,
  volatility: string,
  maxCandleMovement: number,
  count: number,
  basePrice: number
) {
  const tfMs = timeframe * 1000;
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  const oldestCandleStart = currentAlignedStart - (count * tfMs);
  let price = replayToOpen(symbol, oldestCandleStart, timeframe, volatility, maxCandleMovement, 200, basePrice);

  const candles: { t: number; o: string; h: string; l: string; c: string; v: string; closed: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    const candleTime = oldestCandleStart + (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, volatility, timeframe, maxCandleMovement, candleRng);
    candles.push({
      t: candleTime,
      o: ohlc.open.toFixed(8),
      h: ohlc.high.toFixed(8),
      l: ohlc.low.toFixed(8),
      c: ohlc.close.toFixed(8),
      v: '0',
      closed: true,
    });
    price = ohlc.close;
  }
  return candles;
}

function computeOTCCurrentCandle(
  symbol: string,
  serverTimeMs: number,
  timeframe: number,
  volatility: string,
  marketSpeed: string,
  maxCandleMovement: number,
  basePrice: number
) {
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  let price = replayToOpen(symbol, currentAlignedStart, timeframe, volatility, maxCandleMovement, 200, basePrice);
  const candleRng = createCandleRandom(symbol, currentAlignedStart);
  const ohlc = generateCandleOHLC(price, volatility, timeframe, maxCandleMovement, candleRng);
  price = ohlc.open;

  const speedConfig = SPEED_CONFIGS[marketSpeed] || SPEED_CONFIGS.normal;
  const tickInterval = speedConfig.tickInterval;
  const tickVol = speedConfig.volatility / 5;
  const tfMultiplier = TIMEFRAME_VOLATILITY[timeframe] || 1.0;
  const elapsedMs = serverTimeMs - currentAlignedStart;
  const numTicks = Math.floor(elapsedMs / tickInterval);

  let momentum = 0;
  let trendStrength = 0;
  let high = price;
  let low = price;
  const openPrice = price;
  const movementCapPercent = getEffectiveMaxMovementPercent(maxCandleMovement, timeframe);
  const maxAllowedPrice = openPrice * (1 + movementCapPercent / 100);
  const minAllowedPrice = openPrice * (1 - movementCapPercent / 100);

  for (let t = 0; t <= numTicks; t++) {
    const tickTime = currentAlignedStart + t * tickInterval;
    const tickRng = createTickRandom(symbol, tickTime, tickInterval);
    const u1 = Math.max(0.0001, tickRng());
    const u2 = tickRng();
    const gaussian = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    if (tickRng() < 0.15) {
      momentum = (tickRng() - 0.5) * 2;
      trendStrength = 0.3 + tickRng() * 0.4;
    }
    const momentumComponent = momentum * trendStrength * 0.5;
    const randomComponent = gaussian * 0.8;
    const combinedChange = (momentumComponent + randomComponent) * (tickVol / 100) * 0.5 * tfMultiplier;
    const newPrice = price * (1 + combinedChange);
    const maxChange = (tickVol / 100) * tfMultiplier * 1.5;
    const tickClampedPrice = Math.max(price * (1 - maxChange), Math.min(price * (1 + maxChange), newPrice));
    price = Math.max(minAllowedPrice, Math.min(maxAllowedPrice, tickClampedPrice));
    high = Math.max(high, price);
    low = Math.min(low, price);
  }

  return {
    t: currentAlignedStart,
    o: openPrice.toFixed(8),
    h: high.toFixed(8),
    l: low.toFixed(8),
    c: price.toFixed(8),
    v: '0',
    closed: false,
  };
}

// ============ Binance Helpers ============
const BINANCE_SYMBOL_MAP: Record<string, string> = {
  'BTC/USDT': 'BTCUSDT', 'ETH/USDT': 'ETHUSDT', 'BNB/USDT': 'BNBUSDT',
  'SOL/USDT': 'SOLUSDT', 'XRP/USDT': 'XRPUSDT', 'ADA/USDT': 'ADAUSDT',
  'DOGE/USDT': 'DOGEUSDT', 'DOT/USDT': 'DOTUSDT', 'LINK/USDT': 'LINKUSDT',
  'AVAX/USDT': 'AVAXUSDT', 'LTC/USDT': 'LTCUSDT', 'MATIC/USDT': 'MATICUSDT',
};

const TIMEFRAME_TO_BINANCE: Record<number, string> = {
  5: '1m', 10: '1m', 30: '1m', 60: '1m', 300: '5m', 900: '15m', 3600: '1h',
};

function toBinanceSymbol(symbol: string): string | null {
  return BINANCE_SYMBOL_MAP[symbol] || null;
}

async function fetchBinanceKlines(binanceSymbol: string, interval: string, limit: number) {
  // Use data-api.binance.vision (unrestricted) with fallback to api.binance.com
  const endpoints = [
    `https://data-api.binance.vision/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${limit}`,
    `https://api1.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${limit}`,
    `https://api.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${limit}`,
  ];
  
  let lastErr = '';
  for (const url of endpoints) {
    try {
      const resp = await fetch(url);
      if (resp.status === 451 || resp.status === 403) {
        lastErr = `Geo-restricted (${resp.status})`;
        continue; // try next endpoint
      }
      if (!resp.ok) {
        const text = await resp.text();
        lastErr = `${resp.status}: ${text}`;
        continue;
      }
      const data = await resp.json();
      return (data as (string | number)[][]).map(kline => ({
        t: Number(kline[0]),
        o: String(kline[1]),
        h: String(kline[2]),
        l: String(kline[3]),
        c: String(kline[4]),
        v: String(kline[5]),
        closed: Boolean(kline[6] < Date.now()),
      }));
    } catch (e) {
      lastErr = String(e);
      continue;
    }
  }
  throw new Error(`All Binance endpoints failed: ${lastErr}`);
}

// ============ Settings Cache ============
interface CachedSettings {
  volatility: string;
  marketSpeed: string;
  maxCandleMovement: number;
  fetchedAt: number;
}
let settingsCache: CachedSettings | null = null;

let _supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }
  return _supabase;
}

async function fetchSettings(): Promise<{ volatility: string; marketSpeed: string; maxCandleMovement: number }> {
  if (settingsCache && (Date.now() - settingsCache.fetchedAt) < 30000) {
    return settingsCache;
  }
  let volatility = 'medium', marketSpeed = 'normal', maxCandleMovement = 0.15;
  try {
    const { data } = await getSupabase()
      .from('platform_settings').select('value').eq('key', 'otc_settings').single();
    if (data?.value) {
      const val = data.value as Record<string, unknown>;
      volatility = (val.volatility_level as string) || 'medium';
      marketSpeed = (val.market_speed as string) || 'normal';
      maxCandleMovement = Number(val.max_candle_movement ?? 0.15);
    }
  } catch { /* defaults */ }
  settingsCache = { volatility, marketSpeed, maxCandleMovement, fetchedAt: Date.now() };
  return settingsCache;
}

// ============ DB Operations (service role bypasses RLS) ============
async function upsertCandles(
  candles: { t: number; o: string; h: string; l: string; c: string; v: string; closed: boolean }[],
  symbol: string, timeframeStr: string, marketType: string, source: string
) {
  if (candles.length === 0) return;
  const sb = getSupabase();
  const rows = candles.map(c => ({
    symbol,
    timeframe: timeframeStr,
    market_type: marketType,
    t: c.t,
    o: c.o,
    h: c.h,
    l: c.l,
    c: c.c,
    v: c.v,
    closed: c.closed,
    source,
    updated_at: new Date().toISOString(),
  }));

  // Batch upsert in chunks of 100
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    const { error } = await sb.from('candles').upsert(chunk, {
      onConflict: 'symbol,timeframe,t',
    });
    if (error) {
      console.error(`Upsert error for ${symbol}:`, error.message);
    }
  }
}

async function readCandles(
  symbol: string, timeframeStr: string, limit: number, beforeT?: number
) {
  const sb = getSupabase();
  let query = sb.from('candles')
    .select('t, o, h, l, c, v, closed, market_type, source')
    .eq('symbol', symbol)
    .eq('timeframe', timeframeStr)
    .order('t', { ascending: false })
    .limit(limit);

  if (beforeT && beforeT > 0) {
    query = query.lt('t', beforeT);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).reverse(); // return ascending order
}

// ============ Main Handler ============
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const serverTime = Date.now();
    const url = new URL(req.url);
    let body: Record<string, unknown> = {};
    if (req.method === 'POST') {
      try { body = await req.json(); } catch { /* */ }
    }

    const mode = (body.mode as string) || url.searchParams.get('mode') || 'history';
    const symbol = (body.symbol as string) || url.searchParams.get('symbol');
    const marketType = (body.marketType as string) || url.searchParams.get('marketType') || 'REAL';
    const timeframeSec = parseInt((body.timeframe as string) || url.searchParams.get('timeframe') || '60');
    const limit = Math.min(parseInt((body.limit as string) || url.searchParams.get('limit') || '200'), 500);
    const beforeT = parseInt((body.before as string) || url.searchParams.get('before') || '0');

    // Map timeframe seconds to string key for DB
    const tfStr = `${timeframeSec}s`;
    // Binance interval string
    const binanceInterval = TIMEFRAME_TO_BINANCE[timeframeSec];

    if (!symbol && mode !== 'cron-tick') {
      return new Response(JSON.stringify({ error: 'symbol is required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ============ MODE: backfill ============
    // Fetches historical candles and stores in DB
    if (mode === 'backfill') {
      const isOTC = marketType === 'OTC';
      const sb = getSupabase();

      // Check how many candles already exist for this symbol/timeframe
      const { count: existingCount } = await sb.from('candles')
        .select('id', { count: 'exact', head: true })
        .eq('symbol', symbol)
        .eq('timeframe', tfStr);

      // Only backfill if we have fewer than 50 candles (avoids race between users)
      const needsBackfill = (existingCount ?? 0) < 50;

      if (isOTC) {
        const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
        const basePrice = await getBasePrice(symbol);

        if (needsBackfill) {
          const candles = generateOTCHistoricalCandles(symbol, serverTime, timeframeSec, volatility, maxCandleMovement, limit, basePrice);
          await upsertCandles(candles, symbol, tfStr, 'OTC', 'synthetic');
        }

        // Always compute & upsert current candle so it's fresh
        const current = computeOTCCurrentCandle(symbol, serverTime, timeframeSec, volatility, marketSpeed, maxCandleMovement, basePrice);
        await upsertCandles([current], symbol, tfStr, 'OTC', 'synthetic');

        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType: 'OTC',
          count: existingCount ?? 0, status: needsBackfill ? 'backfilled' : 'already-populated',
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } else {
        // REAL market - Binance
        const binSym = toBinanceSymbol(symbol);
        if (!binSym || !binanceInterval) {
          const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
          const basePrice = await getBasePrice(symbol!);
          if (needsBackfill) {
            const candles = generateOTCHistoricalCandles(symbol!, serverTime, timeframeSec, volatility, maxCandleMovement, limit, basePrice);
            await upsertCandles(candles, symbol!, tfStr, 'REAL', 'synthetic');
          }
          const current = computeOTCCurrentCandle(symbol!, serverTime, timeframeSec, volatility, marketSpeed, maxCandleMovement, basePrice);
          await upsertCandles([current], symbol!, tfStr, 'REAL', 'synthetic');
          return new Response(JSON.stringify({
            serverTime, symbol, timeframe: timeframeSec, marketType: 'REAL',
            count: existingCount ?? 0, status: needsBackfill ? 'backfilled-synthetic' : 'already-populated',
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        if (needsBackfill) {
          try {
            const klines = await fetchBinanceKlines(binSym, binanceInterval, limit);
            await upsertCandles(klines, symbol, tfStr, 'REAL', 'binance');
            return new Response(JSON.stringify({
              serverTime, symbol, timeframe: timeframeSec, marketType: 'REAL',
              count: klines.length, status: 'backfilled',
            }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
          } catch (err) {
            console.error(`Binance backfill error for ${symbol}:`, err);
            return new Response(JSON.stringify({ error: 'Binance API error', detail: String(err) }), {
              status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
          }
        } else {
          return new Response(JSON.stringify({
            serverTime, symbol, timeframe: timeframeSec, marketType: 'REAL',
            count: existingCount ?? 0, status: 'already-populated',
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
      }
    }

    // ============ MODE: tick ============
    // Ingests latest candle and returns it
    if (mode === 'tick') {
      const isOTC = marketType === 'OTC';
      
      if (isOTC) {
        const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
        const basePrice = await getBasePrice(symbol);
        const current = computeOTCCurrentCandle(symbol, serverTime, timeframeSec, volatility, marketSpeed, maxCandleMovement, basePrice);
        
        // Check if previous candle needs closing
        const prevCandleStart = current.t - (timeframeSec * 1000);
        const prevState = computeOTCCurrentCandle(symbol, current.t - 1, timeframeSec, volatility, marketSpeed, maxCandleMovement, basePrice);
        if (prevState.t === prevCandleStart) {
          const closedPrev = { ...prevState, closed: true };
          await upsertCandles([closedPrev, current], symbol, tfStr, 'OTC', 'synthetic');
        } else {
          await upsertCandles([current], symbol, tfStr, 'OTC', 'synthetic');
        }
        
        return new Response(JSON.stringify({
          type: 'candle', marketType: 'OTC', symbol, timeframe: tfStr,
          serverTime,
          ...current,
          source: 'synthetic',
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
      } else {
        // REAL market
        const binSym = toBinanceSymbol(symbol);
        if (!binSym || !binanceInterval) {
          // Fallback: treat as synthetic if not a known Binance symbol
          const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
          const basePrice = await getBasePrice(symbol!);
          const current = computeOTCCurrentCandle(symbol!, serverTime, timeframeSec, volatility, marketSpeed, maxCandleMovement, basePrice);
          await upsertCandles([current], symbol!, tfStr, 'REAL', 'synthetic');
          return new Response(JSON.stringify({
            type: 'candle', marketType: 'REAL', symbol, timeframe: tfStr,
            serverTime, ...current, source: 'synthetic',
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
        }
        
        try {
          const klines = await fetchBinanceKlines(binSym, binanceInterval, 2);
          if (klines.length > 0) {
            await upsertCandles(klines, symbol, tfStr, 'REAL', 'binance');
            const latest = klines[klines.length - 1];
            return new Response(JSON.stringify({
              type: 'candle', marketType: 'REAL', symbol, timeframe: tfStr,
              serverTime,
              ...latest,
              source: 'binance',
            }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
          }
          return new Response(JSON.stringify({ error: 'No data from Binance' }), {
            status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        } catch (err) {
          console.error(`Binance tick error for ${symbol}:`, err);
          return new Response(JSON.stringify({ error: 'Binance API error' }), {
            status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }
    }

    // ============ MODE: history ============
    // Read candles from DB
    if (mode === 'history') {
      try {
        const candles = await readCandles(symbol, tfStr, limit, beforeT > 0 ? beforeT : undefined);
        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType,
          candles,
          count: candles.length,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error('History read error:', err);
        return new Response(JSON.stringify({ error: 'Failed to read candles' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // ============ MODE: cron-tick ============
    // Called by pg_cron every minute - processes ALL active symbols
    if (mode === 'cron-tick') {
      const sb = getSupabase();
      const { data: markets, error: marketsErr } = await sb
        .from('markets')
        .select('symbol, type, current_price')
        .eq('is_active', true);

      if (marketsErr || !markets || markets.length === 0) {
        return new Response(JSON.stringify({
          serverTime, status: 'no_active_markets', error: marketsErr?.message,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      const timeframes = [5, 10, 30, 60, 300, 900, 3600];
      const results: { symbol: string; timeframes: number; status: string }[] = [];

      for (const market of markets) {
        const mType = (market.type === 'crypto') ? 'REAL' : 'OTC';
        let processedTFs = 0;

        for (const tf of timeframes) {
          const tfKey = `${tf}s`;
          try {
            if (mType === 'OTC') {
              const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
              const mBasePrice = Number(market.current_price) || await getBasePrice(market.symbol);
              const current = computeOTCCurrentCandle(market.symbol, serverTime, tf, volatility, marketSpeed, maxCandleMovement, mBasePrice);
              const prevCandleStart = current.t - (tf * 1000);
              const prevState = computeOTCCurrentCandle(market.symbol, current.t - 1, tf, volatility, marketSpeed, maxCandleMovement, mBasePrice);
              if (prevState.t === prevCandleStart) {
                await upsertCandles([{ ...prevState, closed: true }, current], market.symbol, tfKey, 'OTC', 'synthetic');
              } else {
                await upsertCandles([current], market.symbol, tfKey, 'OTC', 'synthetic');
              }
              processedTFs++;
            } else {
              const binSym = toBinanceSymbol(market.symbol);
              const binInterval = TIMEFRAME_TO_BINANCE[tf];
              if (binSym && binInterval) {
                const klines = await fetchBinanceKlines(binSym, binInterval, 2);
                if (klines.length > 0) {
                  await upsertCandles(klines, market.symbol, tfKey, 'REAL', 'binance');
                  processedTFs++;
                }
              }
            }
          } catch (err) {
            console.error(`[cron-tick] Error ${market.symbol} ${tf}s:`, err);
          }
        }
        results.push({ symbol: market.symbol, timeframes: processedTFs, status: 'ok' });
      }

      return new Response(JSON.stringify({
        serverTime, status: 'cron-tick-complete',
        marketsProcessed: results.length, results,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // ============ MODE: debug ============
    if (mode === 'debug') {
      const t = parseInt((body.t as string) || url.searchParams.get('t') || '0');
      if (t <= 0) {
        return new Response(JSON.stringify({ error: 't (bucket start ms) is required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      const sb = getSupabase();
      const { data, error } = await sb.from('candles')
        .select('*')
        .eq('symbol', symbol || '')
        .eq('timeframe', tfStr)
        .eq('t', t)
        .single();
      
      if (error || !data) {
        return new Response(JSON.stringify({ error: 'Candle not found', t, symbol, timeframe: tfStr }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      return new Response(JSON.stringify({ serverTime, candle: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ 
      error: 'Invalid mode. Use "backfill", "tick", "history", "cron-tick", or "debug"' 
    }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Candle server error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...getCorsHeaders(req.headers.get('origin')), 'Content-Type': 'application/json' },
    });
  }
});
