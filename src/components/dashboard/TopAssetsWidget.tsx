import React, { useMemo } from 'react';
import { useTrading } from '@/contexts/TradingContext';
import { TrendingUp, TrendingDown, Star, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import CurrencyIcon from '@/components/CurrencyIcon';
import { Skeleton } from '@/components/ui/skeleton';

// Mini sparkline SVG component
const MiniSparkline: React.FC<{ data: number[]; positive: boolean }> = ({ data, positive }) => {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 48;
  const h = 20;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ');
  const color = positive ? '#34d399' : '#f87171';
  
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="opacity-70">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const TopAssetsWidget: React.FC = () => {
  const { markets, trades } = useTrading();

  const marketPerformance = useMemo(() => {
    const closedTrades = trades.filter(t => t.status !== 'open');
    const perfMap = new Map<string, {
      symbol: string; name: string; type: 'forex' | 'crypto' | 'otc';
      trades: number; wins: number; losses: number; profit: number; loss: number;
      netPnL: number; winRate: number; icon?: string; currentPrice: number;
      change24h: number; profitPercentage: number;
    }>();

    markets.forEach(m => {
      perfMap.set(m.symbol, {
        symbol: m.symbol, name: m.name, type: m.type, trades: 0, wins: 0,
        losses: 0, profit: 0, loss: 0, netPnL: 0, winRate: 0, icon: m.icon,
        currentPrice: m.current_price, change24h: m.change_24h,
        profitPercentage: m.profit_percentage || 85,
      });
    });

    closedTrades.forEach(trade => {
      const existing = perfMap.get(trade.market_symbol);
      if (existing) {
        existing.trades++;
        if (trade.status === 'won') { existing.wins++; existing.profit += trade.profit || 0; }
        else if (trade.status === 'lost') { existing.losses++; existing.loss += trade.amount; }
      }
    });

    perfMap.forEach(perf => {
      perf.netPnL = perf.profit - perf.loss;
      const validTrades = perf.wins + perf.losses;
      perf.winRate = validTrades > 0 ? (perf.wins / validTrades) * 100 : 0;
    });

    return Array.from(perfMap.values());
  }, [markets, trades]);

  const topAssets = useMemo(() => {
    const withTrades = marketPerformance.filter(m => m.trades > 0);
    if (withTrades.length > 0) {
      return withTrades.sort((a, b) => b.netPnL - a.netPnL).slice(0, 5);
    }
    return marketPerformance.sort((a, b) => b.change24h - a.change24h).slice(0, 5);
  }, [marketPerformance]);

  const hasUserTrades = topAssets.some(a => a.trades > 0);

  const formatPrice = (price: number, type: 'forex' | 'crypto' | 'otc') => {
    if (type === 'forex') return price.toFixed(4);
    return price >= 1000 ? price.toLocaleString('en-US', { maximumFractionDigits: 0 }) : price.toFixed(2);
  };

  // Generate fake sparkline data from price & change
  const generateSparkline = (price: number, change: number): number[] => {
    const points = 12;
    const arr: number[] = [];
    const startPrice = price / (1 + change / 100);
    for (let i = 0; i < points; i++) {
      const progress = i / (points - 1);
      const noise = (Math.sin(i * 2.5) * 0.003 + Math.cos(i * 1.7) * 0.002) * price;
      arr.push(startPrice + (price - startPrice) * progress + noise);
    }
    return arr;
  };

  if (topAssets.length === 0) {
    return (
      <div className="rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm p-4 lg:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Star className="w-5 h-5 text-muted-foreground/50" />
          <h3 className="text-sm lg:text-base font-semibold text-foreground">Top Assets</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-6">
          <Star className="w-8 h-8 text-muted-foreground/20 mb-2" />
          <p className="text-sm text-muted-foreground">No markets available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3 lg:mb-4">
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm lg:text-base font-semibold text-foreground">
            {hasUserTrades ? 'Your Top Assets' : 'Trending Assets'}
          </h3>
        </div>
        <Link to="/market" className="text-[11px] text-primary font-medium flex items-center gap-0.5 no-underline hover:underline">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="divide-y divide-border/20">
        {topAssets.map((asset) => (
          <Link
            key={asset.symbol}
            to="/trading"
            className="flex items-center gap-2.5 py-3 first:pt-0 last:pb-0 transition-all hover:bg-muted/10 -mx-1 px-1 rounded-lg no-underline group"
          >
            <CurrencyIcon symbol={asset.symbol} size="sm" />
            
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-xs lg:text-sm text-foreground truncate">{asset.symbol}</p>
              <p className="text-[10px] text-muted-foreground truncate">{asset.name}</p>
            </div>

            {/* Mini Sparkline - hidden on very small screens */}
            <div className="hidden sm:block shrink-0">
              <MiniSparkline
                data={generateSparkline(asset.currentPrice, asset.change24h)}
                positive={asset.change24h >= 0}
              />
            </div>

            {/* Price & Change */}
            <div className="text-right shrink-0 min-w-[60px]">
              <p className="text-xs lg:text-sm font-mono text-foreground">
                ${formatPrice(asset.currentPrice, asset.type)}
              </p>
              <div className={`flex items-center justify-end gap-0.5 text-[10px] ${
                asset.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {asset.change24h >= 0 ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                <span>{asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%</span>
              </div>
            </div>

            {/* Payout Badge */}
            <div className="shrink-0">
              <span className="inline-block text-[9px] lg:text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                {asset.profitPercentage}%
              </span>
            </div>

            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
          </Link>
        ))}
      </div>

      {!hasUserTrades && (
        <p className="text-[10px] text-muted-foreground/60 text-center mt-3 pt-3 border-t border-border/20">
          Start trading to see your personalized top performers
        </p>
      )}
    </div>
  );
};

export default TopAssetsWidget;
