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

// ============ Per-Symbol Config ============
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
let allConfigsCache: { configs: Map<string, SymbolConfig>; fetchedAt: number } | null = null;

async function getSymbolConfig(symbol: string): Promise<SymbolConfig> {
  const cached = symbolConfigCache.get(symbol);
  if (cached && (Date.now() - cached.fetchedAt) < 15000) {
    return cached.config;
  }
  try {
    const sb = getSupabase();
    const { data } = await sb
      .from('otc_market_config')
      .select('*')
      .eq('symbol', symbol)
      .maybeSingle();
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
  } catch (e) {
    console.error(`Failed to fetch config for ${symbol}:`, e);
  }
  return DEFAULT_SYMBOL_CONFIG;
}

async function getAllSymbolConfigs(): Promise<Map<string, SymbolConfig>> {
  if (allConfigsCache && (Date.now() - allConfigsCache.fetchedAt) < 15000) {
    return allConfigsCache.configs;
  }
  const configs = new Map<string, SymbolConfig>();
  try {
    const sb = getSupabase();
    const { data } = await sb.from('otc_market_config').select('*');
    if (data) {
      for (const row of data) {
        configs.set(row.symbol, {
          mode: row.mode as SymbolConfig['mode'],
          base_volatility_percent: Number(row.base_volatility_percent),
          trend_strength_percent: Number(row.trend_strength_percent),
          bias_percent: Number(row.bias_percent),
          spike_probability_percent: Number(row.spike_probability_percent),
          spike_strength_percent: Number(row.spike_strength_percent),
        });
      }
    }
  } catch (e) {
    console.error('Failed to fetch all symbol configs:', e);
  }
  allConfigsCache = { configs, fetchedAt: Date.now() };
  return configs;
}

// ============ OTC Price Generation ============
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

// ============ Natural Candle Generation with Per-Symbol Config ============

// Gaussian via Box-Muller
function gaussian(rng: () => number): number {
  const u1 = Math.max(0.0001, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Momentum state kept per-symbol via seed to create trend continuation
function getCandleMomentum(symbol: string, candleTimeMs: number, lookback: number = 5): number {
  // Use previous candle seeds to derive momentum direction
  let momentum = 0;
  const tfMs = 60000; // approximate for momentum calc
  for (let i = 1; i <= lookback; i++) {
    const prevRng = createCandleRandom(symbol, candleTimeMs - i * tfMs);
    prevRng(); prevRng(); // skip ahead
    momentum += (prevRng() - 0.5) * (1 / i); // recent candles matter more
  }
  return Math.tanh(momentum * 2); // normalize to [-1, 1]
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
  
  // === 1. Determine candle "character" (varied body sizes) ===
  const candleType = rng(); // 0-1 determines candle personality
  let bodyScale: number;
  if (candleType < 0.08) {
    bodyScale = 0.05 + rng() * 0.1; // ~8% doji candles (very small body)
  } else if (candleType < 0.20) {
    bodyScale = 0.1 + rng() * 0.3;  // ~12% small body
  } else if (candleType < 0.75) {
    bodyScale = 0.4 + rng() * 0.6;  // ~55% normal body
  } else if (candleType < 0.92) {
    bodyScale = 0.8 + rng() * 0.7;  // ~17% large body
  } else {
    bodyScale = 1.3 + rng() * 0.8;  // ~8% very large body (marubozu-like)
  }
  
  // === 2. Directional move with gaussian + momentum ===
  const g = gaussian(rng);
  const randomMove = g * baseVol * 0.5 * bodyScale;
  
  // Momentum: tendency to continue direction from recent candles
  let momentumBias = 0;
  if (candleTimeMs > 0 && symbol) {
    const momentum = getCandleMomentum(symbol, candleTimeMs);
    momentumBias = momentum * baseVol * 0.25 * (0.5 + rng() * 0.5);
  }
  
  // === 3. Trend component based on mode ===
  let trendMove = 0;
  const trendStr = config.trend_strength_percent * tfMultiplier;
  switch (config.mode) {
    case 'TREND_UP':
      trendMove = trendStr * (0.3 + rng() * 0.7);
      break;
    case 'TREND_DOWN':
      trendMove = -trendStr * (0.3 + rng() * 0.7);
      break;
    case 'VOLATILE':
      trendMove = gaussian(rng) * trendStr * 1.5;
      bodyScale *= (1.2 + rng() * 0.5); // volatile = bigger bodies
      break;
    case 'SQUEEZE':
      trendMove = (rng() - 0.5) * trendStr * 0.2;
      bodyScale *= 0.4; // squeeze = smaller bodies
      break;
    case 'RANGE':
    default:
      trendMove = (rng() - 0.5) * trendStr * 0.6;
      break;
  }
  
  // === 4. Bias component ===
  let biasMove = 0;
  if (config.bias_percent > 0 && rng() < (config.bias_percent / 100)) {
    biasMove = (rng() > 0.5 ? 1 : -1) * baseVol * 0.4;
  }
  
  // === 5. Calculate close with movement cap ===
  const totalMove = randomMove + momentumBias + trendMove + biasMove;
  const effectiveMax = Math.max(0.03, globalMaxMovement * tfMultiplier);
  const clampedMove = Math.max(-effectiveMax, Math.min(effectiveMax, totalMove));
  const close = open * (1 + clampedMove / 100);
  
  // === 6. Realistic wick generation ===
  const bodyRange = Math.abs(close - open);
  const minWick = open * 0.00008 * tfMultiplier; // minimum visible wick
  
  // Determine wick style
  const wickStyle = rng();
  let upperWickRatio: number;
  let lowerWickRatio: number;
  
  if (wickStyle < 0.10) {
    // Hammer/inverted hammer - one long wick
    upperWickRatio = rng() < 0.5 ? (1.5 + rng() * 2.5) : (0.1 + rng() * 0.3);
    lowerWickRatio = rng() < 0.5 ? (0.1 + rng() * 0.3) : (1.5 + rng() * 2.5);
  } else if (wickStyle < 0.25) {
    // Long wicks both sides (spinning top)
    upperWickRatio = 0.8 + rng() * 1.5;
    lowerWickRatio = 0.8 + rng() * 1.5;
  } else if (wickStyle < 0.40) {
    // Almost no wicks (marubozu-like)
    upperWickRatio = rng() * 0.15;
    lowerWickRatio = rng() * 0.15;
  } else {
    // Normal wicks with asymmetry
    upperWickRatio = 0.2 + rng() * 0.8;
    lowerWickRatio = 0.2 + rng() * 0.8;
  }
  
  // For doji candles, wicks should be more prominent
  if (bodyRange < open * 0.0001) {
    const dojiWick = baseVol * open / 100 * (0.3 + rng() * 0.5);
    upperWickRatio = dojiWick / Math.max(bodyRange, open * 0.00001);
    lowerWickRatio = dojiWick / Math.max(bodyRange, open * 0.00001);
  }
  
  const upperWick = Math.max(minWick, bodyRange * upperWickRatio);
  const lowerWick = Math.max(minWick, bodyRange * lowerWickRatio);
  
  let high = Math.max(open, close) + upperWick;
  let low = Math.min(open, close) - lowerWick;
  
  // === 7. Spike logic (sharp wick extensions) ===
  if (rng() * 100 < config.spike_probability_percent) {
    const spikeAmount = open * (config.spike_strength_percent / 100) * tfMultiplier;
    const spikeDir = rng();
    if (spikeDir > 0.5) {
      high += spikeAmount * (0.5 + rng() * 0.5);
    } else {
      low -= spikeAmount * (0.5 + rng() * 0.5);
    }
  }
  
  // === 8. Cap wicks to max movement ===
  const wickCapFactor = 1.8;
  const maxHigh = open * (1 + (effectiveMax * wickCapFactor) / 100);
  const minLow = open * (1 - (effectiveMax * wickCapFactor) / 100);
  high = Math.min(maxHigh, high);
  low = Math.max(minLow, low);
  
  // Ensure valid OHLC
  high = Math.max(high, Math.max(open, close));
  low = Math.min(low, Math.min(open, close));
  
  return { open, high, low, close };
}

function replayToOpen(
  symbol: string,
  targetCandleStart: number,
  timeframe: number,
  config: SymbolConfig,
  globalMaxMovement: number,
  replayCount = 200,
  basePrice = 100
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

function generateOTCHistoricalCandles(
  symbol: string,
  serverTimeMs: number,
  timeframe: number,
  config: SymbolConfig,
  globalMaxMovement: number,
  count: number,
  basePrice: number
) {
  const tfMs = timeframe * 1000;
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  const oldestCandleStart = currentAlignedStart - (count * tfMs);
  let price = replayToOpen(symbol, oldestCandleStart, timeframe, config, globalMaxMovement, 200, basePrice);

  const candles: { t: number; o: string; h: string; l: string; c: string; v: string; closed: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    const candleTime = oldestCandleStart + (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, timeframe, config, candleRng, globalMaxMovement, candleTime, symbol);
    candles.push({
      t: candleTime,
      o: ohlc.open.toFixed(8), h: ohlc.high.toFixed(8),
      l: ohlc.low.toFixed(8), c: ohlc.close.toFixed(8),
      v: '0', closed: true,
    });
    price = ohlc.close;
  }
  return candles;
}

function computeOTCCurrentCandle(
  symbol: string,
  serverTimeMs: number,
  timeframe: number,
  config: SymbolConfig,
  marketSpeed: string,
  globalMaxMovement: number,
  basePrice: number
) {
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  let price = replayToOpen(symbol, currentAlignedStart, timeframe, config, globalMaxMovement, 200, basePrice);
  const candleRng = createCandleRandom(symbol, currentAlignedStart);
  const targetOhlc = generateCandleOHLC(price, timeframe, config, candleRng, globalMaxMovement, currentAlignedStart, symbol);
  const openPrice = targetOhlc.open;
  price = openPrice;

  const speedConfig = SPEED_CONFIGS[marketSpeed] || SPEED_CONFIGS.normal;
  const tickInterval = speedConfig.tickInterval;
  const tickVol = (config.base_volatility_percent || speedConfig.volatility) / 5;
  const tfMultiplier = TIMEFRAME_VOLATILITY[timeframe] || 1.0;
  const elapsedMs = serverTimeMs - currentAlignedStart;
  const totalCandleMs = timeframe * 1000;
  const progress = Math.min(1, elapsedMs / totalCandleMs); // 0 to 1
  const numTicks = Math.floor(elapsedMs / tickInterval);

  let momentum = 0;
  let trendStrength = 0;
  let high = price;
  let low = price;
  const effectiveMax = Math.max(0.03, globalMaxMovement * tfMultiplier);
  const maxAllowedPrice = openPrice * (1 + effectiveMax / 100);
  const minAllowedPrice = openPrice * (1 - effectiveMax / 100);

  // Gravitate toward target close as candle progresses
  const targetClose = targetOhlc.close;

  // Mode-based tick bias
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
    
    const g = gaussian(tickRng);
    
    // Momentum shifts happen less frequently but are more impactful
    if (tickRng() < 0.08) {
      momentum = (tickRng() - 0.5) * 2;
      trendStrength = 0.4 + tickRng() * 0.5;
    }
    // Gradual momentum decay
    momentum *= 0.995;
    
    const momentumComponent = momentum * trendStrength * 0.4;
    const randomComponent = g * 0.7;
    const biasComponent = modeBias * (config.trend_strength_percent / 100);
    
    // Pull toward target close (stronger as candle nears end)
    const pullStrength = tickProgress * tickProgress * 0.15; // quadratic ramp
    const pullDirection = (targetClose - price) / Math.max(Math.abs(targetClose - openPrice), openPrice * 0.0001);
    const pullComponent = pullDirection * pullStrength;
    
    const squeezeScale = config.mode === 'SQUEEZE' ? 0.3 : 1.0;
    const combinedChange = ((momentumComponent + randomComponent + biasComponent + pullComponent) * (tickVol / 100) * 0.5 * tfMultiplier) * squeezeScale;
    const newPrice = price * (1 + combinedChange);
    const maxChange = (tickVol / 100) * tfMultiplier * 1.8;
    const tickClampedPrice = Math.max(price * (1 - maxChange), Math.min(price * (1 + maxChange), newPrice));
    price = Math.max(minAllowedPrice, Math.min(maxAllowedPrice, tickClampedPrice));
    high = Math.max(high, price);
    low = Math.min(low, price);
  }

  return {
    t: currentAlignedStart,
    o: openPrice.toFixed(8), h: high.toFixed(8),
    l: low.toFixed(8), c: price.toFixed(8),
    v: '0', closed: false,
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
  const endpoints = [
    `https://data-api.binance.vision/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${limit}`,
    `https://api1.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${limit}`,
    `https://api.binance.com/api/v3/klines?symbol=${binanceSymbol}&interval=${interval}&limit=${limit}`,
  ];
  let lastErr = '';
  for (const url of endpoints) {
    try {
      const resp = await fetch(url);
      if (resp.status === 451 || resp.status === 403) { lastErr = `Geo-restricted (${resp.status})`; continue; }
      if (!resp.ok) { const text = await resp.text(); lastErr = `${resp.status}: ${text}`; continue; }
      const data = await resp.json();
      return (data as (string | number)[][]).map(kline => ({
        t: Number(kline[0]), o: String(kline[1]), h: String(kline[2]),
        l: String(kline[3]), c: String(kline[4]), v: String(kline[5]),
        closed: Boolean(kline[6] < Date.now()),
      }));
    } catch (e) { lastErr = String(e); continue; }
  }
  throw new Error(`All Binance endpoints failed: ${lastErr}`);
}

// ============ Settings Cache ============
interface CachedSettings {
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

async function fetchSettings(): Promise<{ marketSpeed: string; maxCandleMovement: number }> {
  if (settingsCache && (Date.now() - settingsCache.fetchedAt) < 30000) return settingsCache;
  let marketSpeed = 'normal', maxCandleMovement = 0.15;
  try {
    const { data } = await getSupabase()
      .from('platform_settings').select('value').eq('key', 'otc_settings').single();
    if (data?.value) {
      const val = data.value as Record<string, unknown>;
      marketSpeed = (val.market_speed as string) || 'normal';
      maxCandleMovement = Number(val.max_candle_movement ?? 0.15);
    }
  } catch { /* defaults */ }
  settingsCache = { marketSpeed, maxCandleMovement, fetchedAt: Date.now() };
  return settingsCache;
}

// ============ DB Operations ============
async function upsertCandles(
  candles: { t: number; o: string; h: string; l: string; c: string; v: string; closed: boolean }[],
  symbol: string, timeframeStr: string, marketType: string, source: string
) {
  if (candles.length === 0) return;
  const sb = getSupabase();
  const rows = candles.map(c => ({
    symbol, timeframe: timeframeStr, market_type: marketType,
    t: c.t, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v,
    closed: c.closed, source, updated_at: new Date().toISOString(),
  }));
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    const { error } = await sb.from('candles').upsert(chunk, { onConflict: 'symbol,timeframe,t' });
    if (error) console.error(`Upsert error for ${symbol}:`, error.message);
  }
}

async function readCandles(symbol: string, timeframeStr: string, limit: number, beforeT?: number) {
  const sb = getSupabase();
  let query = sb.from('candles')
    .select('t, o, h, l, c, v, closed, market_type, source')
    .eq('symbol', symbol).eq('timeframe', timeframeStr)
    .order('t', { ascending: false }).limit(limit);
  if (beforeT && beforeT > 0) query = query.lt('t', beforeT);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).reverse();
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
    const tfStr = `${timeframeSec}s`;
    const binanceInterval = TIMEFRAME_TO_BINANCE[timeframeSec];

    if (!symbol && mode !== 'cron-tick') {
      return new Response(JSON.stringify({ error: 'symbol is required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ============ MODE: backfill ============
    if (mode === 'backfill') {
      const isOTC = marketType === 'OTC';
      const sb = getSupabase();
      const { count: existingCount } = await sb.from('candles')
        .select('id', { count: 'exact', head: true })
        .eq('symbol', symbol).eq('timeframe', tfStr);
      const needsBackfill = (existingCount ?? 0) < 50;

      if (isOTC) {
        const { marketSpeed, maxCandleMovement } = await fetchSettings();
        const config = await getSymbolConfig(symbol!);
        const basePrice = await getBasePrice(symbol!);

        if (needsBackfill) {
          const candles = generateOTCHistoricalCandles(symbol!, serverTime, timeframeSec, config, maxCandleMovement, limit, basePrice);
          await upsertCandles(candles, symbol!, tfStr, 'OTC', 'synthetic');
        }
        const current = computeOTCCurrentCandle(symbol!, serverTime, timeframeSec, config, marketSpeed, maxCandleMovement, basePrice);
        await upsertCandles([current], symbol!, tfStr, 'OTC', 'synthetic');

        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType: 'OTC',
          count: existingCount ?? 0, status: needsBackfill ? 'backfilled' : 'already-populated',
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } else {
        const binSym = toBinanceSymbol(symbol!);
        if (!binSym || !binanceInterval) {
          const { marketSpeed, maxCandleMovement } = await fetchSettings();
          const config = await getSymbolConfig(symbol!);
          const basePrice = await getBasePrice(symbol!);
          if (needsBackfill) {
            const candles = generateOTCHistoricalCandles(symbol!, serverTime, timeframeSec, config, maxCandleMovement, limit, basePrice);
            await upsertCandles(candles, symbol!, tfStr, 'REAL', 'synthetic');
          }
          const current = computeOTCCurrentCandle(symbol!, serverTime, timeframeSec, config, marketSpeed, maxCandleMovement, basePrice);
          await upsertCandles([current], symbol!, tfStr, 'REAL', 'synthetic');
          return new Response(JSON.stringify({
            serverTime, symbol, timeframe: timeframeSec, marketType: 'REAL',
            count: existingCount ?? 0, status: needsBackfill ? 'backfilled-synthetic' : 'already-populated',
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        if (needsBackfill) {
          try {
            const klines = await fetchBinanceKlines(binSym, binanceInterval, limit);
            await upsertCandles(klines, symbol!, tfStr, 'REAL', 'binance');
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
    if (mode === 'tick') {
      const isOTC = marketType === 'OTC';
      if (isOTC) {
        const { marketSpeed, maxCandleMovement } = await fetchSettings();
        const config = await getSymbolConfig(symbol!);
        const basePrice = await getBasePrice(symbol!);
        const current = computeOTCCurrentCandle(symbol!, serverTime, timeframeSec, config, marketSpeed, maxCandleMovement, basePrice);
        const prevCandleStart = current.t - (timeframeSec * 1000);
        const prevState = computeOTCCurrentCandle(symbol!, current.t - 1, timeframeSec, config, marketSpeed, maxCandleMovement, basePrice);
        if (prevState.t === prevCandleStart) {
          await upsertCandles([{ ...prevState, closed: true }, current], symbol!, tfStr, 'OTC', 'synthetic');
        } else {
          await upsertCandles([current], symbol!, tfStr, 'OTC', 'synthetic');
        }
        return new Response(JSON.stringify({
          type: 'candle', marketType: 'OTC', symbol, timeframe: tfStr,
          serverTime, ...current, source: 'synthetic',
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
      } else {
        const binSym = toBinanceSymbol(symbol!);
        if (!binSym || !binanceInterval) {
          const { marketSpeed, maxCandleMovement } = await fetchSettings();
          const config = await getSymbolConfig(symbol!);
          const basePrice = await getBasePrice(symbol!);
          const current = computeOTCCurrentCandle(symbol!, serverTime, timeframeSec, config, marketSpeed, maxCandleMovement, basePrice);
          await upsertCandles([current], symbol!, tfStr, 'REAL', 'synthetic');
          return new Response(JSON.stringify({
            type: 'candle', marketType: 'REAL', symbol, timeframe: tfStr,
            serverTime, ...current, source: 'synthetic',
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
        }
        try {
          const klines = await fetchBinanceKlines(binSym, binanceInterval, 2);
          if (klines.length > 0) {
            await upsertCandles(klines, symbol!, tfStr, 'REAL', 'binance');
            const latest = klines[klines.length - 1];
            return new Response(JSON.stringify({
              type: 'candle', marketType: 'REAL', symbol, timeframe: tfStr,
              serverTime, ...latest, source: 'binance',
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
    if (mode === 'history') {
      try {
        const candles = await readCandles(symbol!, tfStr, limit, beforeT > 0 ? beforeT : undefined);
        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType, candles, count: candles.length,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error('History read error:', err);
        return new Response(JSON.stringify({ error: 'Failed to read candles' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // ============ MODE: cron-tick ============
    if (mode === 'cron-tick') {
      const sb = getSupabase();
      const { data: markets, error: marketsErr } = await sb
        .from('markets').select('symbol, type, current_price').eq('is_active', true);

      if (marketsErr || !markets || markets.length === 0) {
        return new Response(JSON.stringify({
          serverTime, status: 'no_active_markets', error: marketsErr?.message,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      const { marketSpeed, maxCandleMovement } = await fetchSettings();
      const allConfigs = await getAllSymbolConfigs();
      const timeframes = [5, 10, 30, 60, 300, 900, 3600];
      const results: { symbol: string; timeframes: number; status: string }[] = [];

      for (const market of markets) {
        const mType = (market.type === 'crypto') ? 'REAL' : 'OTC';
        let processedTFs = 0;

        for (const tf of timeframes) {
          const tfKey = `${tf}s`;
          try {
            if (mType === 'OTC') {
              const config = allConfigs.get(market.symbol) || DEFAULT_SYMBOL_CONFIG;
              const mBasePrice = Number(market.current_price) || await getBasePrice(market.symbol);
              const current = computeOTCCurrentCandle(market.symbol, serverTime, tf, config, marketSpeed, maxCandleMovement, mBasePrice);
              const prevCandleStart = current.t - (tf * 1000);
              const prevState = computeOTCCurrentCandle(market.symbol, current.t - 1, tf, config, marketSpeed, maxCandleMovement, mBasePrice);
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
        .select('*').eq('symbol', symbol || '').eq('timeframe', tfStr).eq('t', t).single();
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
