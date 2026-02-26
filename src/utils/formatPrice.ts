/**
 * Dynamic price formatting based on price magnitude.
 * Micro-price assets (e.g. BTAC/USDT ~0.045) get more decimals.
 */
export function formatPrice(price: number): string {
  if (price < 0.001) return price.toFixed(8);
  if (price < 0.01) return price.toFixed(6);
  if (price < 1) return price.toFixed(5);
  if (price < 100) return price.toFixed(4);
  return price.toFixed(2);
}
