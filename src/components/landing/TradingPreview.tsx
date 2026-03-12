import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const TradingPreview: React.FC = React.memo(() => {
  const [price, setPrice] = useState(67432.50);
  const [priceHistory, setPriceHistory] = useState<number[]>([]);
  const [isUp, setIsUp] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Only animate when visible in viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(() => {
      setPrice(prev => {
        const change = (Math.random() - 0.48) * 50;
        const newPrice = prev + change;
        setIsUp(change > 0);
        setPriceHistory(h => [...h.slice(-30), newPrice]);
        return newPrice;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isVisible]);

  const { minPrice, maxPrice, range } = useMemo(() => {
    const min = Math.min(...priceHistory, price);
    const max = Math.max(...priceHistory, price);
    return { minPrice: min, maxPrice: max, range: max - min || 1 };
  }, [priceHistory, price]);

  const chartPath = useMemo(() => {
    if (priceHistory.length < 2) return null;
    const points = priceHistory.map((p, i) => 
      `${(i / priceHistory.length) * 400} ${100 - ((p - minPrice) / range) * 100}`
    );
    const linePath = `M 0 ${100 - ((priceHistory[0] - minPrice) / range) * 100} ${points.map(p => `L ${p}`).join(' ')}`;
    const areaPath = `${linePath} L 400 100 L 0 100 Z`;
    const lastY = 100 - ((priceHistory[priceHistory.length - 1] - minPrice) / range) * 100;
    return { linePath, areaPath, lastY };
  }, [priceHistory, minPrice, range]);

  return (
    <div ref={containerRef} className="glass-card p-6 glow-primary float">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-warning flex items-center justify-center">
            <span className="text-lg font-bold text-warning-foreground">₿</span>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">BTC/USDT</h3>
            <p className="text-xs text-muted-foreground">Bitcoin</p>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-2xl font-mono font-bold ${isUp ? 'text-success' : 'text-destructive'}`}>
            ${price.toFixed(2)}
          </p>
          <div className={`flex items-center gap-1 text-sm ${isUp ? 'text-success' : 'text-destructive'}`}>
            {isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>{isUp ? '+' : ''}{((price - 67432.50) / 67432.50 * 100).toFixed(2)}%</span>
          </div>
        </div>
      </div>

      {/* Mini Chart */}
      <div className="h-32 relative mb-6">
        <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
          {[0, 25, 50, 75, 100].map(y => (
            <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="hsl(var(--border))" strokeWidth="0.5" />
          ))}
          
          {chartPath && (
            <>
              <defs>
                <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" />
                </linearGradient>
                <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                </linearGradient>
              </defs>
              
              <path d={chartPath.areaPath} fill="url(#areaGradient)" />
              <path d={chartPath.linePath} fill="none" stroke="url(#lineGradient)" strokeWidth="2" />
              <circle cx="400" cy={chartPath.lastY} r="4" fill="hsl(var(--primary))" className="animate-pulse" />
            </>
          )}
        </svg>
      </div>

      {/* Trading Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button className="btn-trading-up py-4 rounded-xl flex flex-col items-center gap-1 transition-all duration-200">
          <TrendingUp className="w-5 h-5" />
          <span className="font-bold">CALL</span>
          <span className="text-xs opacity-80">Higher</span>
        </button>
        <button className="btn-trading-down py-4 rounded-xl flex flex-col items-center gap-1 transition-all duration-200">
          <TrendingDown className="w-5 h-5" />
          <span className="font-bold">PUT</span>
          <span className="text-xs opacity-80">Lower</span>
        </button>
      </div>

      {/* Trade Info */}
      <div className="mt-4 grid grid-cols-3 gap-4 text-center">
        <div className="p-3 rounded-lg bg-secondary/50">
          <p className="text-xs text-muted-foreground">Amount</p>
          <p className="font-semibold font-mono text-foreground">$100</p>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50">
          <p className="text-xs text-muted-foreground">Expiry</p>
          <p className="font-semibold font-mono text-foreground">1 min</p>
        </div>
        <div className="p-3 rounded-lg bg-secondary/50">
          <p className="text-xs text-muted-foreground">Profit</p>
          <p className="font-semibold font-mono text-success">90%</p>
        </div>
      </div>
    </div>
  );
});

TradingPreview.displayName = 'TradingPreview';

export default TradingPreview;
