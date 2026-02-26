import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// ---- Server-side Cache ----
interface CachedSettings {
  volatility: string;
  marketSpeed: string;
  maxCandleMovement: number;
  fetchedAt: number;
}

let settingsCache: CachedSettings | null = null;
const SETTINGS_TTL = 30_000; // 30s

function getCachedSettings(): CachedSettings | null {
  if (settingsCache && (Date.now() - settingsCache.fetchedAt) < SETTINGS_TTL) {
    return settingsCache;
  }
  return null;
}

// ---- Deterministic PRNG ----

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

function createTickRandom(symbol: string, timestampMs: number, intervalMs: number): () => number {
  const roundedTime = Math.floor(timestampMs / intervalMs) * intervalMs;
  return createSeededRandom(`tick:${symbol}:${roundedTime}`);
}

function createCandleRandom(symbol: string, candleTimeMs: number): () => number {
  return createSeededRandom(`${symbol}:${candleTimeMs}`);
}

// ---- Price Generation ----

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
  const cached = basePriceCache.get(symbol);
  if (cached && (Date.now() - cached.fetchedAt) < 60000) {
    return cached.price;
  }
  if (FALLBACK_PRICES[symbol]) {
    return FALLBACK_PRICES[symbol];
  }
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

// Replay candle chain to get the open price for a given aligned candle start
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

function generateHistoricalCandles(
  symbol: string,
  serverTimeMs: number,
  timeframe: number,
  volatility: string,
  maxCandleMovement: number,
  count: number,
  basePrice: number
): { time: number; open: number; high: number; low: number; close: number }[] {
  const tfMs = timeframe * 1000;
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  const oldestCandleStart = currentAlignedStart - (count * tfMs);

  let price = replayToOpen(symbol, oldestCandleStart, timeframe, volatility, maxCandleMovement, 200, basePrice);

  const candles: { time: number; open: number; high: number; low: number; close: number }[] = [];
  for (let i = 0; i < count; i++) {
    const candleTime = oldestCandleStart + (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, volatility, timeframe, maxCandleMovement, candleRng);
    candles.push({ time: candleTime, ...ohlc });
    price = ohlc.close;
  }
  return candles;
}

function computeCurrentPrice(
  symbol: string,
  serverTimeMs: number,
  timeframe: number,
  volatility: string,
  marketSpeed: string,
  maxCandleMovement: number,
  basePrice: number
): { price: number; candleStart: number } {
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);

  let price = replayToOpen(symbol, currentAlignedStart, timeframe, volatility, maxCandleMovement, 200, basePrice);

  // Generate the current (incomplete) candle's open
  const candleRng = createCandleRandom(symbol, currentAlignedStart);
  const ohlc = generateCandleOHLC(price, volatility, timeframe, maxCandleMovement, candleRng);
  price = ohlc.open; // start from open, then apply ticks

  const speedConfig = SPEED_CONFIGS[marketSpeed] || SPEED_CONFIGS.normal;
  const tickInterval = speedConfig.tickInterval;
  const tickVolatility = speedConfig.volatility / 5;
  const tfMultiplier = TIMEFRAME_VOLATILITY[timeframe] || 1.0;
  const elapsedMs = serverTimeMs - currentAlignedStart;
  const numTicks = Math.floor(elapsedMs / tickInterval);

  let momentum = 0;
  let trendStrength = 0;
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
    const combinedChange = (momentumComponent + randomComponent) * (tickVolatility / 100) * 0.5 * tfMultiplier;
    const newPrice = price * (1 + combinedChange);
    const maxChange = (tickVolatility / 100) * tfMultiplier * 1.5;
    const tickClampedPrice = Math.max(price * (1 - maxChange), Math.min(price * (1 + maxChange), newPrice));
    price = Math.max(minAllowedPrice, Math.min(maxAllowedPrice, tickClampedPrice));
  }

  return { price, candleStart: currentAlignedStart };
}

// ---- Lazy Supabase client ----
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
  const cached = getCachedSettings();
  if (cached) return cached;

  let volatility = 'medium';
  let marketSpeed = 'normal';
  let maxCandleMovement = 0.15;

  try {
    const { data: settings } = await getSupabase()
      .from('platform_settings')
      .select('value')
      .eq('key', 'otc_settings')
      .single();

    if (settings?.value) {
      const val = settings.value as Record<string, unknown>;
      volatility = (val.volatility_level as string) || 'medium';
      marketSpeed = (val.market_speed as string) || 'normal';
      maxCandleMovement = Number(val.max_candle_movement ?? 0.15);
    }
  } catch { /* use defaults */ }

  settingsCache = { volatility, marketSpeed, maxCandleMovement, fetchedAt: Date.now() };
  return settingsCache;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const serverTime = Date.now();
    const url = new URL(req.url);

    let mode = url.searchParams.get('mode') || 'time';
    let symbol = url.searchParams.get('symbol');
    let timeframe = parseInt(url.searchParams.get('timeframe') || '5');
    let symbols: string[] = [];
    let parsedBody: Record<string, unknown> = {};

    if (req.method === 'POST') {
      try {
        parsedBody = await req.json();
        mode = (parsedBody.mode as string) || mode;
        symbol = (parsedBody.symbol as string) || symbol;
        timeframe = (parsedBody.timeframe as number) || timeframe;
        symbols = (parsedBody.symbols as string[]) || [];
      } catch { /* use query params */ }
    }

    // Fast path for time sync - no DB call needed
    if (mode === 'time') {
      return new Response(
        JSON.stringify({ serverTime }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } }
      );
    }

    if (mode === 'price') {
      if (!symbol) {
        return new Response(
          JSON.stringify({ error: 'symbol is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
      const bp = await getBasePrice(symbol);
      const result = computeCurrentPrice(symbol, serverTime, timeframe, volatility, marketSpeed, maxCandleMovement, bp);

      return new Response(
        JSON.stringify({
          serverTime,
          symbol,
          price: result.price,
          candleStart: result.candleStart,
          timeframe,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } }
      );
    }

    if (mode === 'batch') {
      if (!symbols.length) {
        const symParam = url.searchParams.get('symbols');
        if (symParam) symbols = symParam.split(',').map(s => s.trim()).filter(Boolean);
      }

      if (!symbols.length || symbols.length > 20) {
        return new Response(
          JSON.stringify({ error: 'Provide 1-20 symbols' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { volatility, marketSpeed, maxCandleMovement } = await fetchSettings();
      const prices: Record<string, { price: number; candleStart: number }> = {};
      for (const sym of symbols) {
        const bp = await getBasePrice(sym);
        prices[sym] = computeCurrentPrice(sym, serverTime, timeframe, volatility, marketSpeed, maxCandleMovement, bp);
      }

      return new Response(
        JSON.stringify({ serverTime, timeframe, prices }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } }
      );
    }

    if (mode === 'candles') {
      if (!symbol) {
        return new Response(
          JSON.stringify({ error: 'symbol is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const count = Math.min(Math.max(parseInt((parsedBody.count as string) || url.searchParams.get('count') || '200'), 1), 500);
      const beforeParam = (parsedBody.before as number) || parseInt(url.searchParams.get('before') || '0');
      const referenceTime = beforeParam > 0 ? beforeParam : serverTime;
      const { volatility, maxCandleMovement } = await fetchSettings();
      const bp = await getBasePrice(symbol);
      const candles = generateHistoricalCandles(symbol, referenceTime, timeframe, volatility, maxCandleMovement, count, bp);

      return new Response(
        JSON.stringify({ serverTime, symbol, timeframe, candles, before: beforeParam || null }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } }
      );
    }

    if (mode === 'health-check') {
      // Record this check in the database
      const start = Date.now();
      let isOnline = true;
      let rtt = 0;
      try {
        // Quick self-test: compute a price to verify engine works
        computeCurrentPrice('OTC-EUR/USD', serverTime, 5, 'medium', 'normal', 0.15, 1.0850);
        rtt = Date.now() - start;
      } catch {
        isOnline = false;
        rtt = Date.now() - start;
      }

      // Write to database via service role
      try {
        await getSupabase().from('otc_engine_uptime').insert({
          is_online: isOnline,
          response_time: rtt,
          server_time: serverTime,
        });
      } catch (e) {
        console.error('Failed to write uptime record:', e);
      }

      return new Response(
        JSON.stringify({ serverTime, isOnline, responseTime: rtt }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } }
      );
    }

    if (mode === 'uptime-history') {
      const hours = Math.min(Math.max(parseInt((parsedBody.hours as string) || url.searchParams.get('hours') || '24'), 1), 168);
      const { data, error } = await getSupabase()
        .from('otc_engine_uptime')
        .select('is_online, response_time, checked_at')
        .gte('checked_at', new Date(Date.now() - hours * 60 * 60 * 1000).toISOString())
        .order('checked_at', { ascending: true });

      if (error) {
        return new Response(
          JSON.stringify({ error: 'Failed to fetch uptime history' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ serverTime, hours, records: data || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid mode. Use "time", "price", "batch", "candles", "health-check", or "uptime-history"' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('OTC price engine error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
