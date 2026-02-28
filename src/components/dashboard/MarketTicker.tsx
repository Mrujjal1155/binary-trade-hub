import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useWebSocketPrices } from '@/hooks/useWebSocketPrices';
import { TrendingUp, TrendingDown } from 'lucide-react';

const TICKER_SYMBOLS = ['BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT'];

interface TickerPrice {
  price: number;
  prevPrice: number;
  timestamp: number;
}

const MarketTicker: React.FC = () => {
  const [prices, setPrices] = useState<Record<string, TickerPrice>>({});
  const prevPricesRef = useRef<Record<string, number>>({});

  const handlePriceUpdate = useCallback((update: { symbol: string; price: number; timestamp: number }) => {
    setPrices(prev => ({
      ...prev,
      [update.symbol]: {
        price: update.price,
        prevPrice: prevPricesRef.current[update.symbol] || update.price,
        timestamp: update.timestamp,
      }
    }));
    prevPricesRef.current[update.symbol] = update.price;
  }, []);

  useWebSocketPrices({
    symbols: TICKER_SYMBOLS,
    onPriceUpdate: handlePriceUpdate,
    enabled: true,
  });

  const tickerItems = TICKER_SYMBOLS.map(symbol => {
    const data = prices[symbol];
    const price = data?.price || 0;
    const change = data ? ((data.price - data.prevPrice) / data.prevPrice) * 100 : 0;
    const isUp = change >= 0;
    const name = symbol.split('/')[0];

    return { symbol, name, price, change, isUp };
  });

  // Duplicate for seamless scroll
  const allItems = [...tickerItems, ...tickerItems];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/20 bg-card/30 backdrop-blur-sm">
      <div className="flex items-center">
        {/* Live indicator */}
        <div className="shrink-0 px-3 py-2.5 border-r border-border/20 flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Live</span>
        </div>

        {/* Scrolling ticker */}
        <div className="flex-1 overflow-hidden">
          <div className="flex animate-scroll-left gap-0">
            {allItems.map((item, i) => (
              <div
                key={`${item.symbol}-${i}`}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 border-r border-border/10"
              >
                <span className="text-[11px] font-bold text-foreground">{item.name}</span>
                <span className="text-[11px] font-mono text-foreground/80">
                  {item.price > 0 ? `$${item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
                </span>
                {item.price > 0 && (
                  <span className={`flex items-center gap-0.5 text-[10px] font-semibold ${item.isUp ? 'text-emerald-400' : 'text-destructive'}`}>
                    {item.isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(item.change).toFixed(2)}%
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketTicker;
