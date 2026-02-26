/**
 * Deterministic Price Replay Engine
 * 
 * Matches the server-side OTC price engine exactly.
 * All clients with the same server time produce the same price.
 * 
 * Key principle: Instead of accumulating ticks incrementally (which drifts),
 * we REPLAY all ticks from candle start to current time on every update.
 */

import { createCandleRandom, createTickRandom } from './seededRandom';

// Must match server & candle engine constants exactly
const VOLATILITY_SETTINGS: Record<string, { min: number; max: number }> = {
  low: { min: -0.10, max: 0.10 },
  medium: { min: -0.25, max: 0.25 },
  high: { min: -0.50, max: 0.50 },
};

const TIMEFRAME_VOLATILITY: Record<number, number> = {
  5: 0.6, 10: 0.65, 15: 0.75, 30: 0.9, 60: 1.0, 300: 1.3, 900: 1.6, 3600: 2.0,
};

export const FALLBACK_PRICES: Record<string, number> = {
  'OTC-EUR/USD': 1.0850, 'OTC-GBP/USD': 1.2650, 'OTC-USD/JPY': 149.50,
  'OTC-BTC/USD': 67000, 'OTC-ETH/USD': 3500, 'OTC-GOLD': 2050,
  'EUR/USD': 1.0850, 'GBP/USD': 1.2650, 'USD/JPY': 149.50,
  'AUD/USD': 0.6550, 'BTC/USDT': 67000, 'ETH/USDT': 3500,
  'BTACUSDT': 0.04500,
};

export function getAlignedCandleStart(timestampMs: number, timeframeSec: number): number {
  const tfMs = timeframeSec * 1000;
  return Math.floor(timestampMs / tfMs) * tfMs;
}

export function generateCandleOHLC(
  open: number, vol = 'medium', tf = 60, rng: () => number = Math.random
) {
  const settings = VOLATILITY_SETTINGS[vol] || VOLATILITY_SETTINGS.medium;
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
}

/**
 * Replay the candle chain to find the deterministic open price
 * at a given aligned candle start. Matches server's replayToOpen exactly.
 */
export function replayToOpen(
  symbol: string, targetCandleStart: number, timeframe: number,
  volatility: string, replayCount = 200
): number {
  const tfMs = timeframe * 1000;
  const basePrice = FALLBACK_PRICES[symbol] || 100;
  const initRng = createCandleRandom(symbol, targetCandleStart - ((replayCount + 1) * tfMs));
  let price = basePrice * (0.997 + initRng() * 0.006);

  for (let i = replayCount; i >= 1; i--) {
    const candleTime = targetCandleStart - (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, volatility, timeframe, candleRng);
    price = ohlc.close;
  }
  return price;
}

/**
 * Generate deterministic historical candles.
 * Matches server's generateHistoricalCandles exactly.
 */
export function generateHistoricalCandles(
  symbol: string, serverTimeMs: number, timeframe: number,
  volatility: string, count: number
) {
  const tfMs = timeframe * 1000;
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);
  const oldestCandleStart = currentAlignedStart - (count * tfMs);

  let price = replayToOpen(symbol, oldestCandleStart, timeframe, volatility);

  const candles: { time: number; open: number; high: number; low: number; close: number }[] = [];
  for (let i = 0; i < count; i++) {
    const candleTime = oldestCandleStart + (i * tfMs);
    const candleRng = createCandleRandom(symbol, candleTime);
    const ohlc = generateCandleOHLC(price, volatility, timeframe, candleRng);
    candles.push({ time: candleTime, ...ohlc });
    price = ohlc.close;
  }
  return candles;
}

export interface CurrentCandleState {
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  candleStart: number;
}

/**
 * Compute the current candle's full state by replaying all ticks
 * from candle start to the given server time.
 * Matches server's computeCurrentPrice exactly.
 */
export function computeCurrentCandleState(
  symbol: string, serverTimeMs: number, timeframe: number,
  volatility: string, marketSpeed: string
): CurrentCandleState {
  const currentAlignedStart = getAlignedCandleStart(serverTimeMs, timeframe);

  // Get open price via replay
  let price = replayToOpen(symbol, currentAlignedStart, timeframe, volatility);

  // Generate the current candle's OHLC shape (for open price)
  const candleRng = createCandleRandom(symbol, currentAlignedStart);
  const ohlc = generateCandleOHLC(price, volatility, timeframe, candleRng);
  price = ohlc.open;

  const SPEED_CONFIGS: Record<string, { tickInterval: number; volatility: number }> = {
    slow: { tickInterval: 700, volatility: 0.05 },
    normal: { tickInterval: 500, volatility: 0.15 },
    fast: { tickInterval: 300, volatility: 0.30 },
  };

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
    price = Math.max(price * (1 - maxChange), Math.min(price * (1 + maxChange), newPrice));

    high = Math.max(high, price);
    low = Math.min(low, price);
  }

  return {
    price,
    open: openPrice,
    high,
    low,
    close: price,
    candleStart: currentAlignedStart,
  };
}
