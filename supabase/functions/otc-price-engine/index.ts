import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// ---- Per-Symbol Config ----
interface SymbolConfig {
  mode: 'RANGE' | 'TREND_UP' | 'TREND_DOWN' | 'VOLATILE' | 'SQUEEZE';
  base_volatility_percent: number;
  trend_strength_percent: number;
  bias_percent: number;
  spike_probability_percent: number;
  spike_strength_percent: number;
}

const DEFAULT_SYMBOL_CONFIG: SymbolConfig = {
  mode: 'RANGE',
  base_volatility_percent: 0.15,
  trend_strength_percent: 0,
  bias_percent: 0,
  spike_probability_percent: 5,
  spike_strength_percent: 0.3,
};

const symbolConfigCache: Map<string, { config: SymbolConfig; fetchedAt: number }> = new Map();

async function getSymbolConfig(symbol: string): Promise<SymbolConfig> {
  const cached = symbolConfigCache.get(symbol);
  if (cached && (Date.now() - cached.fetchedAt) < 15000) return cached.config;
  try {
    const sb = getSupabase();
    const { data } = await sb.from('otc_market_config').select('*').eq('symbol', symbol).maybeSingle();
    if (data) {
      const config: SymbolConfig = {
        mode: data.mode as SymbolConfig['mode'],
        base_volatility_percent: Number(data.base_volatility_percent),
        trend_strength_percent: Number(data.trend_strength_percent),
        bias_percent: Number(data.bias_percent),
        spike_probability_percent: Number(data.spike_probability_percent),
        spike_strength_percent: Number(data.spike_strength_percent),
      };
      symbolConfigCache.set(symbol, { config, fetchedAt: Date.now() });
      return config;
    }
  } catch (e) { console.error(`Failed to fetch config for ${symbol}:`, e); }
  return DEFAULT_SYMBOL_CONFIG;
}

// ---- Server-side Cache ----
interface CachedSettings {
  marketSpeed: string;
  maxCandleMovement: number;
  fetchedAt: number;
}

let settingsCache: CachedSettings | null = null;
const SETTINGS_TTL = 30_000;

function getCachedSettings(): CachedSettings | null {
  if (settingsCache && (Date.now() - settingsCache.fetchedAt) < SETTINGS_TTL) return settingsCache;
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
const TIMEFRAME_VOLATILITY: Record<number, number> = {
  5: 0.45, 10: 0.65, 30: 0.9, 60: 1.0, 300: 1.3, 900: 1.6, 3600: 2.0,
};

const FALLBACK_PRICES: Record<string, number> = {
  'OTC-EUR/USD': 1.0850, 'OTC-GBP/USD': 1.2650, 'OTC-USD/JPY': 149.50,
  'OTC-BTC/USD': 67000, 'OTC-ETH/USD': 3500, 'OTC-GOLD': 2050,
  'EUR/USD': 1.0850, 'GBP/USD': 1.2650, 'USD/JPY': 149.50,
  'AUD/USD': 0.6550, 'BTC/USDT': 67000, 'ETH/USDT': 3500,
};

const basePriceCache: Map<string, { price: number; fetchedAt: number }> = new Map();

async function getBasePrice(symbol: string): Promise<number> {
  const cached = basePriceCache.get(symbol);
  if (cached && (Date.now() - cached.fetchedAt) < 60000) return cached.price;
  if (FALLBACK_PRICES[symbol]) return FALLBACK_PRICES[symbol];
  try {
    const sb = getSupabase();
    const { data } = await sb.from('markets').select('current_price').eq('symbol', symbol).maybeSingle();
    if (data?.current_price && data.current_price > 0) {
      const price = Number(data.current_price);
      basePriceCache.set(symbol, { price, fetchedAt: Date.now() });
      return price;
    }
  } catch (e) { console.error(`Failed to fetch base price for ${symbol}:`, e); }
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

// Gaussian via Box-Muller
function gaussianRng(rng: () => number): number {
  const u1 = Math.max(0.0001, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function getCandleMomentum(symbol: string, candleTimeMs: number): number {
  let momentum = 0;
  const tfMs = 60000;
  for (let i = 1; i <= 5; i++) {
    const prevRng = createCandleRandom(symbol, candleTimeMs - i * tfMs);
    prevRng(); prevRng();
    momentum += (prevRng() - 0.5) * (1 / i);
  }
  return Math.tanh(momentum * 2);
}

function generateCandleOHLC(
  open: number,
  tf: number,
  config: SymbolConfig,
  rng: () => number,
  globalMaxMovement: number,
  candleTimeMs: number = 0,
  symbol: string = ''
): { open: number; high: number; low: number; close: number } {
  const tfMultiplier = TIMEFRAME_VOLATILITY[tf] || 1.0;
  const baseVol = config.base_volatility_percent * tfMultiplier;
  
  // Varied body sizes
  const candleType = rng();
  let bodyScale: number;
  if (candleType < 0.08) bodyScale = 0.05 + rng() * 0.1;
  else if (candleType < 0.20) bodyScale = 0.1 + rng() * 0.3;
  else if (candleType < 0.75) bodyScale = 0.4 + rng() * 0.6;
  else if (candleType < 0.92) bodyScale = 0.8 + rng() * 0.7;
  else bodyScale = 1.3 + rng() * 0.8;
  
  const g = gaussianRng(rng);
  const randomMove = g * baseVol * 0.5 * bodyScale;
  
  let momentumBias = 0;
  if (candleTimeMs > 0 && symbol) {
    const momentum = getCandleMomentum(symbol, candleTimeMs);
    momentumBias = momentum * baseVol * 0.25 * (0.5 + rng() * 0.5);
  }
  
  let trendMove = 0;
  const trendStr = config.trend_strength_percent * tfMultiplier;
  switch (config.mode) {
    case 'TREND_UP': trendMove = trendStr * (0.3 + rng() * 0.7); break;
    case 'TREND_DOWN': trendMove = -trendStr * (0.3 + rng() * 0.7); break;
    case 'VOLATILE': trendMove = gaussianRng(rng) * trendStr * 1.5; bodyScale *= (1.2 + rng() * 0.5); break;
    case 'SQUEEZE': trendMove = (rng() - 0.5) * trendStr * 0.2; bodyScale *= 0.4; break;
    default: trendMove = (rng() - 0.5) * trendStr * 0.6; break;
  }
  
  let biasMove = 0;
  if (config.bias_percent > 0 && rng() < (config.bias_percent / 100)) {
    biasMove = (rng() > 0.5 ? 1 : -1) * baseVol * 0.4;
  }
  
  const totalMove = randomMove + momentumBias + trendMove + biasMove;
  const effectiveMax = Math.max(0.03, globalMaxMovement * tfMultiplier);
  const clampedMove = Math.max(-effectiveMax, Math.min(effectiveMax, totalMove));
  const close = open * (1 + clampedMove / 100);
  
  // Realistic wicks
  const bodyRange = Math.abs(close - open);
  const minWick = open * 0.00008 * tfMultiplier;
  
  const wickStyle = rng();
  let upperWickRatio: number, lowerWickRatio: number;
  
  if (wickStyle < 0.10) {
    upperWickRatio = rng() < 0.5 ? (1.5 + rng() * 2.5) : (0.1 + rng() * 0.3);
    lowerWickRatio = rng() < 0.5 ? (0.1 + rng() * 0.3) : (1.5 + rng() * 2.5);
  } else if (wickStyle < 0.25) {
    upperWickRatio = 0.8 + rng() * 1.5;
    lowerWickRatio = 0.8 + rng() * 1.5;
  } else if (wickStyle < 0.40) {
    upperWickRatio = rng() * 0.15;
    lowerWickRatio = rng() * 0.15;
  } else {
    upperWickRatio = 0.2 + rng() * 0.8;
    lowerWickRatio = 0.2 + rng() * 0.8;
  }
  
  if (bodyRange < open * 0.0001) {
    const dojiWick = baseVol * open / 100 * (0.3 + rng() * 0.5);
    upperWickRatio = dojiWick / Math.max(bodyRange, open * 0.00001);
    lowerWickRatio = dojiWick / Math.max(bodyRange, open * 0.00001);
  }
  
  const upperWick = Math.max(minWick, bodyRange * upperWickRatio);
  const lowerWick = Math.max(minWick, bodyRange * lowerWickRatio);
  
  let high = Math.max(open, close) + upperWick;
  let low = Math.min(open, close) - lowerWick;
  
  if (rng() * 100 < config.spike_probability_percent) {
    const spikeAmount = open * (config.spike_strength_percent / 100) * tfMultiplier;
    if (rng() > 0.5) high += spikeAmount * (0.5 + rng() * 0.5);
    else low -= spikeAmount * (0.5 + rng() * 0.5);
  }
  
  const wickCapFactor = 1.8;
  high = Math.min(open * (1 + (effectiveMax * wickCapFactor) / 100), high);
  low = Math.max(open * (1 - (effectiveMax * wickCapFactor) / 100), low);
  high = Math.max(high, Math.max(open, close));
  low = Math.min(low, Math.min(open, close));
  
  return { open, high, low, close };
}

function replayToOpen(
  symbol: string, targetCandleStart: number, timeframe: number,
  config: SymbolConfig, globalMaxMovement: number,
  replayCount = 200, basePrice = 100
): number {
  const tfMs = timeframe * 1000;
  const initRng = createCandleRandom(symbol, targetCandleStart - ((replayCount + 1) * tfMs));
  let price = basePrice * (0.997 + initRng() * 0.006);
  for (let i = replayCount; i >= 1; i--) {
    const candleTime = targetCandleStart - (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, timeframe, config, candleRng, globalMaxMovement, candleTime, symbol);
    price = ohlc.close;
  }
  return price;
}

function generateHistoricalCandles(
  symbol: string, serverTimeMs: number, timeframe: number,
  config: SymbolConfig, globalMaxMovement: number,
  count: number, basePrice: number
): { time: number; open: number; high: number; low: number; close: number }[] {
  const tfMs = timeframe * 1000;
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  const oldestCandleStart = currentAlignedStart - (count * tfMs);
  let price = replayToOpen(symbol, oldestCandleStart, timeframe, config, globalMaxMovement, 200, basePrice);
  const candles: { time: number; open: number; high: number; low: number; close: number }[] = [];
  for (let i = 0; i < count; i++) {
    const candleTime = oldestCandleStart + (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, timeframe, config, candleRng, globalMaxMovement, candleTime, symbol);
    candles.push({ time: candleTime, ...ohlc });
    price = ohlc.close;
  }
  return candles;
}

function computeCurrentPrice(
  symbol: string, serverTimeMs: number, timeframe: number,
  config: SymbolConfig, marketSpeed: string,
  globalMaxMovement: number, basePrice: number
): { price: number; candleStart: number } {
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  let price = replayToOpen(symbol, currentAlignedStart, timeframe, config, globalMaxMovement, 200, basePrice);
  const candleRng = createCandleRandom(symbol, currentAlignedStart);
  const targetOhlc = generateCandleOHLC(price, timeframe, config, candleRng, globalMaxMovement, currentAlignedStart, symbol);
  price = targetOhlc.open;
  const targetClose = targetOhlc.close;

  const speedConfig = SPEED_CONFIGS[marketSpeed] || SPEED_CONFIGS.normal;
  const tickInterval = speedConfig.tickInterval;
  const tickVol = (config.base_volatility_percent || speedConfig.volatility) / 5;
  const tfMultiplier = TIMEFRAME_VOLATILITY[timeframe] || 1.0;
  const elapsedMs = serverTimeMs - currentAlignedStart;
  const totalCandleMs = timeframe * 1000;
  const numTicks = Math.floor(elapsedMs / tickInterval);

  let momentum = 0;
  let trendStrength = 0;
  const openPrice = price;
  const effectiveMax = Math.max(0.03, globalMaxMovement * tfMultiplier);
  const maxAllowedPrice = openPrice * (1 + effectiveMax / 100);
  const minAllowedPrice = openPrice * (1 - effectiveMax / 100);

  let modeBias = 0;
  switch (config.mode) {
    case 'TREND_UP': modeBias = 0.12; break;
    case 'TREND_DOWN': modeBias = -0.12; break;
    default: modeBias = 0;
  }

  for (let t = 0; t <= numTicks; t++) {
    const tickTime = currentAlignedStart + t * tickInterval;
    const tickProgress = Math.min(1, (t * tickInterval) / totalCandleMs);
    const tickRng = createTickRandom(symbol, tickTime, tickInterval);
    const g = gaussianRng(tickRng);
    
    if (tickRng() < 0.08) {
      momentum = (tickRng() - 0.5) * 2;
      trendStrength = 0.4 + tickRng() * 0.5;
    }
    momentum *= 0.995;
    
    const momentumComponent = momentum * trendStrength * 0.4;
    const randomComponent = g * 0.7;
    const biasComponent = modeBias * (config.trend_strength_percent / 100);
    
    const pullStrength = tickProgress * tickProgress * 0.15;
    const pullDirection = (targetClose - price) / Math.max(Math.abs(targetClose - openPrice), openPrice * 0.0001);
    const pullComponent = pullDirection * pullStrength;
    
    const squeezeScale = config.mode === 'SQUEEZE' ? 0.3 : 1.0;
    const combinedChange = ((momentumComponent + randomComponent + biasComponent + pullComponent) * (tickVol / 100) * 0.5 * tfMultiplier) * squeezeScale;
    const newPrice = price * (1 + combinedChange);
    const maxChange = (tickVol / 100) * tfMultiplier * 1.8;
    const tickClampedPrice = Math.max(price * (1 - maxChange), Math.min(price * (1 + maxChange), newPrice));
    price = Math.max(minAllowedPrice, Math.min(maxAllowedPrice, tickClampedPrice));
  }

  return { price, candleStart: currentAlignedStart };
}

// ---- Lazy Supabase client ----
let _supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  }
  return _supabase;
}

async function fetchSettings(): Promise<{ marketSpeed: string; maxCandleMovement: number }> {
  const cached = getCachedSettings();
  if (cached) return cached;
  let marketSpeed = 'normal';
  let maxCandleMovement = 0.15;
  try {
    const { data: settings } = await getSupabase()
      .from('platform_settings').select('value').eq('key', 'otc_settings').single();
    if (settings?.value) {
      const val = settings.value as Record<string, unknown>;
      marketSpeed = (val.market_speed as string) || 'normal';
      maxCandleMovement = Number(val.max_candle_movement ?? 0.15);
    }
  } catch { /* use defaults */ }
  settingsCache = { marketSpeed, maxCandleMovement, fetchedAt: Date.now() };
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

    if (mode === 'time') {
      return new Response(JSON.stringify({ serverTime }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
      });
    }

    if (mode === 'price') {
      if (!symbol) {
        return new Response(JSON.stringify({ error: 'symbol is required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { marketSpeed, maxCandleMovement } = await fetchSettings();
      const config = await getSymbolConfig(symbol);
      const bp = await getBasePrice(symbol);
      const result = computeCurrentPrice(symbol, serverTime, timeframe, config, marketSpeed, maxCandleMovement, bp);
      return new Response(JSON.stringify({
        serverTime, symbol, price: result.price, candleStart: result.candleStart, timeframe,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
    }

    if (mode === 'batch') {
      if (!symbols.length) {
        const symParam = url.searchParams.get('symbols');
        if (symParam) symbols = symParam.split(',').map(s => s.trim()).filter(Boolean);
      }
      if (!symbols.length || symbols.length > 20) {
        return new Response(JSON.stringify({ error: 'Provide 1-20 symbols' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { marketSpeed, maxCandleMovement } = await fetchSettings();
      const prices: Record<string, { price: number; candleStart: number }> = {};
      for (const sym of symbols) {
        const config = await getSymbolConfig(sym);
        const bp = await getBasePrice(sym);
        prices[sym] = computeCurrentPrice(sym, serverTime, timeframe, config, marketSpeed, maxCandleMovement, bp);
      }
      return new Response(JSON.stringify({ serverTime, timeframe, prices }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
      });
    }

    if (mode === 'candles') {
      if (!symbol) {
        return new Response(JSON.stringify({ error: 'symbol is required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const count = Math.min(Math.max(parseInt((parsedBody.count as string) || url.searchParams.get('count') || '200'), 1), 500);
      const beforeParam = (parsedBody.before as number) || parseInt(url.searchParams.get('before') || '0');
      const referenceTime = beforeParam > 0 ? beforeParam : serverTime;
      const { maxCandleMovement } = await fetchSettings();
      const config = await getSymbolConfig(symbol);
      const bp = await getBasePrice(symbol);
      const candles = generateHistoricalCandles(symbol, referenceTime, timeframe, config, maxCandleMovement, count, bp);
      return new Response(JSON.stringify({ serverTime, symbol, timeframe, candles, before: beforeParam || null }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
      });
    }

    if (mode === 'health-check') {
      const start = Date.now();
      let isOnline = true;
      let rtt = 0;
      try {
        const defaultConfig = DEFAULT_SYMBOL_CONFIG;
        computeCurrentPrice('OTC-EUR/USD', serverTime, 5, defaultConfig, 'normal', 0.15, 1.0850);
        rtt = Date.now() - start;
      } catch { isOnline = false; rtt = Date.now() - start; }
      try {
        await getSupabase().from('otc_engine_uptime').insert({ is_online: isOnline, response_time: rtt, server_time: serverTime });
      } catch (e) { console.error('Failed to write uptime record:', e); }
      return new Response(JSON.stringify({ serverTime, isOnline, responseTime: rtt }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
      });
    }

    if (mode === 'uptime-history') {
      const hours = Math.min(Math.max(parseInt((parsedBody.hours as string) || url.searchParams.get('hours') || '24'), 1), 168);
      const { data, error } = await getSupabase()
        .from('otc_engine_uptime').select('is_online, response_time, checked_at')
        .gte('checked_at', new Date(Date.now() - hours * 60 * 60 * 1000).toISOString())
        .order('checked_at', { ascending: true });
      if (error) {
        return new Response(JSON.stringify({ error: 'Failed to fetch uptime history' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ serverTime, hours, records: data || [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
      });
    }

    return new Response(
      JSON.stringify({ error: 'Invalid mode. Use "time", "price", "batch", "candles", "health-check", or "uptime-history"' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('OTC price engine error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
