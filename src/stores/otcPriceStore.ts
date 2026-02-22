/**
 * OTC Live Price Store
 * 
 * A centralized store for real-time OTC tick prices.
 * The candle engine updates this store with every tick,
 * and trade placement reads from it to get the exact entry price.
 * 
 * This ensures trade entry prices match what's displayed on the chart.
 */

type PriceListener = (symbol: string, price: number) => void;

class OTCPriceStore {
  private prices: Map<string, number> = new Map();
  private listeners: Set<PriceListener> = new Set();
  private lastUpdateTime: Map<string, number> = new Map();

  /**
   * Update the current tick price for a symbol
   * Called by the candle engine on every tick
   */
  setPrice(symbol: string, price: number): void {
    this.prices.set(symbol, price);
    this.lastUpdateTime.set(symbol, Date.now()); // local time ok for freshness check
    
    // Notify listeners
    this.listeners.forEach(listener => {
      try {
        listener(symbol, price);
      } catch (e) {
        console.error('OTC price listener error:', e);
      }
    });
  }

  /**
   * Get the current tick price for a symbol
   * Returns the exact price displayed on the chart
   */
  getPrice(symbol: string): number | null {
    return this.prices.get(symbol) ?? null;
  }

  /**
   * Get time since last price update (ms)
   * Useful for determining if price is stale
   */
  getLastUpdateAge(symbol: string): number {
    const lastUpdate = this.lastUpdateTime.get(symbol);
    if (!lastUpdate) return Infinity;
    return Date.now() - lastUpdate;
  }

  /**
   * Check if price is fresh (updated within threshold)
   */
  isPriceFresh(symbol: string, thresholdMs: number = 1000): boolean {
    return this.getLastUpdateAge(symbol) < thresholdMs;
  }

  /**
   * Subscribe to price updates
   */
  subscribe(listener: PriceListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Clear price for a symbol (on symbol change)
   */
  clearPrice(symbol: string): void {
    this.prices.delete(symbol);
    this.lastUpdateTime.delete(symbol);
  }

  /**
   * Clear all prices
   */
  clearAll(): void {
    this.prices.clear();
    this.lastUpdateTime.clear();
  }

  /**
   * Debug: Get all current prices
   */
  getAllPrices(): Record<string, number> {
    const result: Record<string, number> = {};
    this.prices.forEach((price, symbol) => {
      result[symbol] = price;
    });
    return result;
  }
}

// Singleton instance - shared across all components
export const otcPriceStore = new OTCPriceStore();

// Helper to check if a symbol uses OTC pricing
export function isOTCOrForexSymbol(symbol: string): boolean {
  return symbol.startsWith('OTC-') || 
         ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD'].includes(symbol);
}
