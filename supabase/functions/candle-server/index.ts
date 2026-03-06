import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

// ============ PRNG (deterministic with SHA256 seed) ============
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

const GLOBAL_SEED_SECRET = Deno.env.get('CANDLE_GLOBAL_SECRET') || Deno.env.get('CRON_SECRET') || 'fallback-global-seed';

function createSeededRandom(symbol: string, timeframeSec: number, bucketStartMs: number, scope = 'candle'): () => number {
  const seedInput = `${symbol}|${timeframeSec}|${bucketStartMs}|${scope}|${GLOBAL_SEED_SECRET}`;
  const seed = hashString(seedInput);
  return mulberry32(seed);
}

function createCandleRandom(symbol: string, timeframeSec: number, candleTimeMs: number): () => number {
  return createSeededRandom(symbol, timeframeSec, candleTimeMs, 'candle');
}

function createTickRandom(symbol: string, timeframeSec: number, timestampMs: number, intervalMs: number): () => number {
  const roundedTime = Math.floor(timestampMs / intervalMs) * intervalMs;
  return createSeededRandom(symbol, timeframeSec, roundedTime, 'tick');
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
  if (cached && (Date.now() - cached.fetchedAt) < 60000) {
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
  if (allConfigsCache && (Date.now() - allConfigsCache.fetchedAt) < 60000) {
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
  if (cached && (Date.now() - cached.fetchedAt) < 120000) return cached.price;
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

// OPTIMIZED: Reduced lookback from 5 to 2 to cut PRNG instantiations
function getCandleMomentum(symbol: string, timeframeSec: number, candleTimeMs: number): number {
  let momentum = 0;
  const tfMs = timeframeSec * 1000;
  for (let i = 1; i <= 2; i++) {
    const prevRng = createCandleRandom(symbol, timeframeSec, candleTimeMs - i * tfMs);
    prevRng(); prevRng();
    momentum += (prevRng() - 0.5) * (1 / i);
  }
  return Math.tanh(momentum * 2);
}

function getMinBodyPercent(tf: number): number {
  if (tf <= 10) return 0.02;
  if (tf <= 30) return 0.015;
  if (tf <= 60) return 0.01;
  return 0.006;
}

function getMinRangePercent(tf: number): number {
  if (tf <= 10) return 0.05;
  if (tf <= 30) return 0.04;
  if (tf <= 60) return 0.03;
  return 0.02;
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
  const trendStr = config.trend_strength_percent * tfMultiplier;

  const randomMove = gaussian(rng) * baseVol * 0.7;

  let trendMove = 0;
  switch (config.mode) {
    case 'TREND_UP':
      trendMove = trendStr * (0.25 + rng() * 0.75);
      break;
    case 'TREND_DOWN':
      trendMove = -trendStr * (0.25 + rng() * 0.75);
      break;
    case 'VOLATILE':
      trendMove = gaussian(rng) * trendStr * 1.2;
      break;
    case 'SQUEEZE':
      trendMove = (rng() - 0.5) * trendStr * 0.2;
      break;
    default:
      trendMove = (rng() - 0.5) * trendStr * 0.5;
      break;
  }

  let momentumMove = 0;
  if (candleTimeMs > 0 && symbol) {
    const momentum = getCandleMomentum(symbol, tf, candleTimeMs);
    momentumMove = momentum * baseVol * 0.3;
  }

  let biasMove = 0;
  if (config.bias_percent > 0 && rng() < (config.bias_percent / 100)) {
    biasMove = (rng() > 0.5 ? 1 : -1) * baseVol * 0.35;
  }

  const effectiveMax = Math.max(0.03, globalMaxMovement * tfMultiplier);
  const deltaPercent = Math.max(-effectiveMax, Math.min(effectiveMax, randomMove + trendMove + momentumMove + biasMove));

  let close = open * (1 + deltaPercent / 100);
  const minBodyAbs = open * (getMinBodyPercent(tf) / 100);
  const bodyAbs = Math.abs(close - open);

  if (bodyAbs < minBodyAbs) {
    const deterministicDir = deltaPercent === 0 ? (rng() >= 0.5 ? 1 : -1) : (deltaPercent > 0 ? 1 : -1);
    close = open + deterministicDir * minBodyAbs;
  }

  const minRangeAbs = open * (getMinRangePercent(tf) / 100);
  const adjustedBodyAbs = Math.abs(close - open);
  const rangeTarget = Math.max(adjustedBodyAbs, minRangeAbs);

  const upperExtra = rng() * rangeTarget * 0.6;
  const lowerExtra = rng() * rangeTarget * 0.6;
  let high = Math.max(open, close) + upperExtra;
  let low = Math.min(open, close) - lowerExtra;

  // Spike extension
  if (rng() * 100 < config.spike_probability_percent) {
    const spikeAmount = open * (config.spike_strength_percent / 100) * tfMultiplier;
    if (rng() > 0.5) high += spikeAmount;
    else low -= spikeAmount;
  }

  // Wick ratio clamp
  const totalRange = Math.max(high - low, minRangeAbs);
  const wickLimit = totalRange * 0.6;
  const upperWick = high - Math.max(open, close);
  const lowerWick = Math.min(open, close) - low;

  if (upperWick > wickLimit) high = Math.max(open, close) + wickLimit;
  if (lowerWick > wickLimit) low = Math.min(open, close) - wickLimit;

  const maxHigh = open * (1 + (effectiveMax * 1.8) / 100);
  const minLow = open * (1 - (effectiveMax * 1.8) / 100);
  high = Math.min(maxHigh, high);
  low = Math.max(minLow, low);

  high = Math.max(high, Math.max(open, close));
  low = Math.min(low, Math.min(open, close));

  return { open, high, low, close };
}

type CandleRow = {
  t: number;
  o: string;
  h: string;
  l: string;
  c: string;
  v: string;
  closed: boolean;
};

function generateClosedCandleFromPrevClose(
  symbol: string,
  timeframeSec: number,
  bucketStart: number,
  prevClose: number,
  config: SymbolConfig,
  globalMaxMovement: number,
): CandleRow {
  const rng = createCandleRandom(symbol, timeframeSec, bucketStart);
  const ohlc = generateCandleOHLC(prevClose, timeframeSec, config, rng, globalMaxMovement, bucketStart, symbol);
  return {
    t: bucketStart,
    o: ohlc.open.toFixed(8),
    h: ohlc.high.toFixed(8),
    l: ohlc.low.toFixed(8),
    c: ohlc.close.toFixed(8),
    v: '0',
    closed: true,
  };
}

// OPTIMIZED: Use stride-based sampling instead of tick-by-tick iteration
// For large timeframes, sample every Nth tick to cap iterations at ~200
function computeOTCCurrentCandleFromOpen(
  symbol: string,
  serverTimeMs: number,
  timeframeSec: number,
  openPrice: number,
  config: SymbolConfig,
  marketSpeed: string,
  globalMaxMovement: number,
): CandleRow {
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframeSec);
  const candleRng = createCandleRandom(symbol, timeframeSec, currentAlignedStart);
  const targetOhlc = generateCandleOHLC(openPrice, timeframeSec, config, candleRng, globalMaxMovement, currentAlignedStart, symbol);

  let price = openPrice;
  const speedConfig = SPEED_CONFIGS[marketSpeed] || SPEED_CONFIGS.normal;
  const tickInterval = speedConfig.tickInterval;
  const tickVol = Math.max(0.01, (config.base_volatility_percent || speedConfig.volatility) / 5);
  const tfMultiplier = TIMEFRAME_VOLATILITY[timeframeSec] || 1.0;
  const elapsedMs = Math.max(0, serverTimeMs - currentAlignedStart);
  const totalCandleMs = timeframeSec * 1000;
  const totalTicks = Math.floor(elapsedMs / tickInterval);

  // OPTIMIZATION: Cap max iterations at 200 by increasing stride
  const MAX_TICKS = 200;
  const stride = totalTicks > MAX_TICKS ? Math.ceil(totalTicks / MAX_TICKS) : 1;
  const strideVolMultiplier = Math.sqrt(stride); // Scale volatility for larger steps

  let momentum = 0;
  let trendStrength = 0;
  let high = openPrice;
  let low = openPrice;

  const effectiveMax = Math.max(0.03, globalMaxMovement * tfMultiplier);
  const maxAllowedPrice = openPrice * (1 + effectiveMax / 100);
  const minAllowedPrice = openPrice * (1 - effectiveMax / 100);
  const targetClose = targetOhlc.close;

  let modeBias = 0;
  switch (config.mode) {
    case 'TREND_UP': modeBias = 0.12; break;
    case 'TREND_DOWN': modeBias = -0.12; break;
    default: modeBias = 0;
  }

  for (let t = 0; t <= totalTicks; t += stride) {
    const tickTime = currentAlignedStart + t * tickInterval;
    const tickProgress = Math.min(1, (t * tickInterval) / totalCandleMs);
    const tickRng = createTickRandom(symbol, timeframeSec, tickTime, tickInterval);
    const g = gaussian(tickRng);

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
    const combinedChange = ((momentumComponent + randomComponent + biasComponent + pullComponent) * (tickVol / 100) * 0.5 * tfMultiplier * strideVolMultiplier) * squeezeScale;

    const newPrice = price * (1 + combinedChange);
    const maxChange = (tickVol / 100) * tfMultiplier * 1.8 * strideVolMultiplier;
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

async function fetchCandleAt(symbol: string, timeframeStr: string, t: number): Promise<CandleRow | null> {
  const { data } = await getSupabase()
    .from('candles')
    .select('t,o,h,l,c,v,closed')
    .eq('symbol', symbol)
    .eq('timeframe', timeframeStr)
    .eq('t', t)
    .maybeSingle();
  return (data as CandleRow | null) || null;
}

async function fetchLatestCandleBefore(symbol: string, timeframeStr: string, t: number): Promise<CandleRow | null> {
  const { data } = await getSupabase()
    .from('candles')
    .select('t,o,h,l,c,v,closed')
    .eq('symbol', symbol)
    .eq('timeframe', timeframeStr)
    .lt('t', t)
    .order('t', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as CandleRow | null) || null;
}

async function fetchCandlesInRange(symbol: string, timeframeStr: string, fromT: number, toT: number): Promise<CandleRow[]> {
  const { data } = await getSupabase()
    .from('candles')
    .select('t,o,h,l,c,v,closed')
    .eq('symbol', symbol)
    .eq('timeframe', timeframeStr)
    .gte('t', fromT)
    .lte('t', toT)
    .order('t', { ascending: true });
  return (data as CandleRow[]) || [];
}

function candleContinuityOk(candle: CandleRow, prevClose: number, timeframeSec: number): boolean {
  const open = Number(candle.o);
  const close = Number(candle.c);
  const high = Number(candle.h);
  const low = Number(candle.l);

  const continuityEpsilon = Math.max(Math.abs(prevClose) * 0.0000001, 0.00000001);
  if (Math.abs(open - prevClose) > continuityEpsilon) return false;

  const minBodyAbs = open * (getMinBodyPercent(timeframeSec) / 100) * 0.8;
  const minRangeAbs = open * (getMinRangePercent(timeframeSec) / 100) * 0.8;

  if (Math.abs(close - open) < minBodyAbs) return false;
  if ((high - low) < minRangeAbs) return false;

  return true;
}

// OPTIMIZED: Cap backfill chain to 50 candles max to prevent CPU spikes
async function ensurePrevCloseChain(
  symbol: string,
  timeframeSec: number,
  timeframeStr: string,
  prevT: number,
  config: SymbolConfig,
  globalMaxMovement: number,
  basePrice: number,
  marketType: 'OTC' | 'REAL',
): Promise<number> {
  const tfMs = timeframeSec * 1000;

  const direct = await fetchCandleAt(symbol, timeframeStr, prevT);
  if (direct) return Number(direct.c);

  const nearest = await fetchLatestCandleBefore(symbol, timeframeStr, prevT);
  let cursorT = nearest ? (Number(nearest.t) + tfMs) : (prevT - (tfMs * 50));
  let rollingClose = nearest ? Number(nearest.c) : basePrice;

  if (cursorT > prevT) return rollingClose;

  // Cap the chain length to prevent excessive CPU
  const maxChainCandles = 50;
  const chainStart = Math.max(cursorT, prevT - maxChainCandles * tfMs);
  if (chainStart > cursorT) {
    // Jump forward - regenerate from basePrice at chain start
    const jumpRng = createCandleRandom(symbol, timeframeSec, chainStart);
    const jumpOhlc = generateCandleOHLC(rollingClose, timeframeSec, config, jumpRng, globalMaxMovement, chainStart, symbol);
    rollingClose = jumpOhlc.close;
    cursorT = chainStart + tfMs;
  }

  const existingInRange = await fetchCandlesInRange(symbol, timeframeStr, cursorT, prevT);
  const map = new Map<number, CandleRow>(existingInRange.map(c => [Number(c.t), c]));
  const generated: CandleRow[] = [];

  for (let t = cursorT; t <= prevT; t += tfMs) {
    const existing = map.get(t);
    if (existing && candleContinuityOk(existing, rollingClose, timeframeSec)) {
      rollingClose = Number(existing.c);
      continue;
    }

    const generatedCandle = generateClosedCandleFromPrevClose(
      symbol, timeframeSec, t, rollingClose, config, globalMaxMovement,
    );

    generated.push(generatedCandle);
    rollingClose = Number(generatedCandle.c);
  }

  if (generated.length) {
    await upsertCandles(generated, symbol, timeframeStr, marketType, 'synthetic');
  }

  return rollingClose;
}

async function ensureContinuousOTCWindow(
  symbol: string,
  timeframeSec: number,
  limit: number,
  serverTimeMs: number,
  config: SymbolConfig,
  marketSpeed: string,
  globalMaxMovement: number,
  basePrice: number,
  marketType: 'OTC' | 'REAL',
  beforeT?: number,
): Promise<{ candles: CandleRow[]; debug: { missingBucketsFixed: number; backfilledCount: number; chainStartT: number; totalBuckets: number; reusedFromDB: number } }> {
  const tfMs = timeframeSec * 1000;
  const endBucketStart = beforeT && beforeT > 0
    ? getAlignedCandleStart(beforeT - 1, timeframeSec)
    : getAlignedCandleStart(serverTimeMs, timeframeSec);

  const startBucket = endBucketStart - ((limit - 1) * tfMs);
  const existing = await fetchCandlesInRange(symbol, `${timeframeSec}s`, startBucket, endBucketStart);
  const existingMap = new Map<number, CandleRow>(existing.map(c => [Number(c.t), c]));

  const prevT = startBucket - tfMs;
  let prevClose = await ensurePrevCloseChain(
    symbol, timeframeSec, `${timeframeSec}s`, prevT, config, globalMaxMovement, basePrice, marketType,
  );

  const candles: CandleRow[] = [];
  const toUpsert: CandleRow[] = [];
  let missingBucketsFixed = 0;
  let reusedFromDB = 0;

  for (let t = startBucket; t <= endBucketStart; t += tfMs) {
    const isCurrentBucket = (!beforeT || beforeT <= 0) && t === endBucketStart;

    if (isCurrentBucket) {
      const current = computeOTCCurrentCandleFromOpen(
        symbol, serverTimeMs, timeframeSec, prevClose, config, marketSpeed, globalMaxMovement,
      );
      candles.push(current);
      toUpsert.push(current);
      prevClose = Number(current.c);
      continue;
    }

    const existingCandle = existingMap.get(t);
    if (existingCandle && candleContinuityOk(existingCandle, prevClose, timeframeSec)) {
      candles.push(existingCandle);
      prevClose = Number(existingCandle.c);
      reusedFromDB++;
      continue;
    }

    missingBucketsFixed++;
    const generated = generateClosedCandleFromPrevClose(
      symbol, timeframeSec, t, prevClose, config, globalMaxMovement,
    );
    candles.push(generated);
    toUpsert.push(generated);
    prevClose = Number(generated.c);
  }

  if (toUpsert.length) {
    await upsertCandles(toUpsert, symbol, `${timeframeSec}s`, marketType, 'synthetic');
  }

  return {
    candles,
    debug: {
      missingBucketsFixed,
      backfilledCount: toUpsert.length,
      chainStartT: startBucket,
      totalBuckets: candles.length,
      reusedFromDB,
    },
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
  if (settingsCache && (Date.now() - settingsCache.fetchedAt) < 60000) return settingsCache;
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

      if (isOTC) {
        const { marketSpeed, maxCandleMovement } = await fetchSettings();
        const config = await getSymbolConfig(symbol!);
        const basePrice = await getBasePrice(symbol!);
        const { candles, debug } = await ensureContinuousOTCWindow(
          symbol!, timeframeSec, Math.max(200, limit), serverTime,
          config, marketSpeed, maxCandleMovement, basePrice, 'OTC',
        );

        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType: 'OTC',
          status: 'backfilled', count: candles.length, debug,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      const binSym = toBinanceSymbol(symbol!);
      if (!binSym || !binanceInterval) {
        const { marketSpeed, maxCandleMovement } = await fetchSettings();
        const config = await getSymbolConfig(symbol!);
        const basePrice = await getBasePrice(symbol!);
        const { candles, debug } = await ensureContinuousOTCWindow(
          symbol!, timeframeSec, Math.max(200, limit), serverTime,
          config, marketSpeed, maxCandleMovement, basePrice, 'REAL',
        );

        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType: 'REAL',
          status: 'backfilled-synthetic', count: candles.length, debug,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      try {
        const klines = await fetchBinanceKlines(binSym, binanceInterval, limit);
        await upsertCandles(klines, symbol!, tfStr, 'REAL', 'binance');
        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType: 'REAL',
          status: 'backfilled', count: klines.length,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error(`Binance backfill error for ${symbol}:`, err);
        return new Response(JSON.stringify({ error: 'Binance API error', detail: String(err) }), {
          status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // ============ MODE: tick ============
    if (mode === 'tick') {
      const isOTC = marketType === 'OTC';

      if (isOTC) {
        const { marketSpeed, maxCandleMovement } = await fetchSettings();
        const config = await getSymbolConfig(symbol!);
        const basePrice = await getBasePrice(symbol!);
        const { candles: windowCandles } = await ensureContinuousOTCWindow(
          symbol!, timeframeSec, 2, serverTime,
          config, marketSpeed, maxCandleMovement, basePrice, 'OTC',
        );
        const current = windowCandles[windowCandles.length - 1];

        return new Response(JSON.stringify({
          type: 'candle', marketType: 'OTC', symbol, timeframe: tfStr,
          serverTime, ...current, source: 'synthetic',
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' } });
      }

      const binSym = toBinanceSymbol(symbol!);
      if (!binSym || !binanceInterval) {
        const { marketSpeed, maxCandleMovement } = await fetchSettings();
        const config = await getSymbolConfig(symbol!);
        const basePrice = await getBasePrice(symbol!);
        const { candles: windowCandles } = await ensureContinuousOTCWindow(
          symbol!, timeframeSec, 2, serverTime,
          config, marketSpeed, maxCandleMovement, basePrice, 'REAL',
        );
        const current = windowCandles[windowCandles.length - 1];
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

    // ============ MODE: history ============
    if (mode === 'history') {
      try {
        if (marketType === 'OTC') {
          const { marketSpeed, maxCandleMovement } = await fetchSettings();
          const config = await getSymbolConfig(symbol!);
          const basePrice = await getBasePrice(symbol!);
          const { candles, debug } = await ensureContinuousOTCWindow(
            symbol!, timeframeSec, limit, serverTime,
            config, marketSpeed, maxCandleMovement, basePrice, 'OTC',
            beforeT > 0 ? beforeT : undefined,
          );

          return new Response(JSON.stringify({
            serverTime, symbol, timeframe: timeframeSec, marketType,
            candles, count: candles.length, debug,
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        const candles = await readCandles(symbol!, tfStr, limit, beforeT > 0 ? beforeT : undefined);
        return new Response(JSON.stringify({
          serverTime, symbol, timeframe: timeframeSec, marketType,
          candles, count: candles.length,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } catch (err) {
        console.error('History read error:', err);
        return new Response(JSON.stringify({ error: 'Failed to read candles' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // ============ MODE: cron-tick ============
    // OPTIMIZED: Only process essential timeframes (60s, 300s) instead of all 7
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
      // OPTIMIZED: Reduced from 7 timeframes to 2 essential ones
      // Other timeframes are generated on-demand when clients request them
      const timeframes = [60, 300];
      const results: { symbol: string; timeframes: number; status: string }[] = [];

      for (const market of markets) {
        const mType = (market.type === 'crypto') ? 'REAL' : 'OTC';
        let processedTFs = 0;
        let latestOTCPrice: number | null = null;

        for (const tf of timeframes) {
          const tfKey = `${tf}s`;
          try {
            if (mType === 'OTC') {
              const config = allConfigs.get(market.symbol) || DEFAULT_SYMBOL_CONFIG;
              const mBasePrice = Number(market.current_price) || await getBasePrice(market.symbol);
              const { candles: _c } = await ensureContinuousOTCWindow(
                market.symbol, tf, 2, serverTime,
                config, marketSpeed, maxCandleMovement, mBasePrice, 'OTC',
              );
              if (tf === 60 && _c.length > 0) {
                latestOTCPrice = Number(_c[_c.length - 1].c);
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

        // Sync OTC latest price back to markets table
        if (mType === 'OTC' && latestOTCPrice && latestOTCPrice > 0) {
          try {
            await sb.from('markets')
              .update({ current_price: latestOTCPrice, updated_at: new Date().toISOString() })
              .eq('symbol', market.symbol);
          } catch (e) {
            console.error(`[cron-tick] Failed to sync OTC price for ${market.symbol}:`, e);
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
