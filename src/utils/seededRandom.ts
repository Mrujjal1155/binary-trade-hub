/**
 * Deterministic seeded PRNG (Mulberry32)
 * All clients with the same seed produce the same sequence.
 * Used to synchronize OTC/simulated chart data across all users.
 */

// Simple string hash (djb2)
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

// Mulberry32 PRNG - fast, good distribution
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Create a seeded random number generator from a string key.
 * Same key always produces the same sequence of numbers.
 */
export function createSeededRandom(key: string): () => number {
  return mulberry32(hashString(key));
}

/**
 * Create a seeded random for a specific candle based on symbol + timestamp.
 * This ensures all users generate the same candle for the same time slot.
 */
export function createCandleRandom(symbol: string, candleTimeMs: number): () => number {
  return createSeededRandom(`${symbol}:${candleTimeMs}`);
}

/**
 * Create a seeded random for a price tick based on symbol + rounded timestamp.
 * The timestamp is rounded to the given interval so all clients sync.
 */
export function createTickRandom(symbol: string, timestampMs: number, intervalMs: number): () => number {
  const roundedTime = Math.floor(timestampMs / intervalMs) * intervalMs;
  return createSeededRandom(`tick:${symbol}:${roundedTime}`);
}
