import React, { useMemo } from 'react';
import { useTrading } from '@/contexts/TradingContext';
import { TrendingUp, TrendingDown, Star, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import CurrencyIcon from '@/components/CurrencyIcon';

const TopAssetsWidget: React.FC = () => {
  const { markets, trades } = useTrading();

  // Calculate user's performance per market
  const marketPerformance = useMemo(() => {
    const closedTrades = trades.filter(t => t.status !== 'open');
    
    const perfMap = new Map<string, { 
      symbol: string;
      name: string;
      type: 'forex' | 'crypto' | 'otc';
      trades: number;
      wins: number;
      losses: number;
      profit: number;
      loss: number;
      netPnL: number;
      winRate: number;
      icon?: string;
      currentPrice: number;
      change24h: number;
    }>();

    // Initialize with markets
    markets.forEach(m => {
      perfMap.set(m.symbol, {
        symbol: m.symbol,
        name: m.name,
        type: m.type,
        trades: 0,
        wins: 0,
        losses: 0,
        profit: 0,
        loss: 0,
        netPnL: 0,
        winRate: 0,
        icon: m.icon,
        currentPrice: m.current_price,
        change24h: m.change_24h,
      });
    });

    // Calculate performance from trades
    closedTrades.forEach(trade => {
      const existing = perfMap.get(trade.market_symbol);
      if (existing) {
        existing.trades++;
        if (trade.status === 'won') {
          existing.wins++;
          existing.profit += trade.profit || 0;
        } else if (trade.status === 'lost') {
          existing.losses++;
          existing.loss += trade.amount;
        }
      }
    });

    // Calculate net P&L and win rate
    perfMap.forEach(perf => {
      perf.netPnL = perf.profit - perf.loss;
      const validTrades = perf.wins + perf.losses;
      perf.winRate = validTrades > 0 ? (perf.wins / validTrades) * 100 : 0;
    });

    return Array.from(perfMap.values());
  }, [markets, trades]);

  // Get top performing assets (by net P&L or by 24h change if no trades)
  const topAssets = useMemo(() => {
    const withTrades = marketPerformance.filter(m => m.trades > 0);
    
    if (withTrades.length > 0) {
      // Sort by net P&L
      return withTrades
        .sort((a, b) => b.netPnL - a.netPnL)
        .slice(0, 5);
    } else {
      // No trades yet - show markets with best 24h change
      return marketPerformance
        .sort((a, b) => b.change24h - a.change24h)
        .slice(0, 5);
    }
  }, [marketPerformance]);

  const hasUserTrades = topAssets.some(a => a.trades > 0);

  const formatPrice = (price: number, type: 'forex' | 'crypto' | 'otc') => {
    if (type === 'forex') {
      return price.toFixed(4);
    }
    return price >= 1000 ? price.toLocaleString('en-US', { maximumFractionDigits: 0 }) : price.toFixed(2);
  };

  return (
    <div className="glass-card p-4 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Star className="w-5 h-5 text-warning" />
          <h3 className="text-base lg:text-lg font-semibold text-foreground">
            {hasUserTrades ? 'Your Top Assets' : 'Trending Assets'}
          </h3>
        </div>
        <Link 
          to="/market" 
          className="text-xs text-primary hover:underline flex items-center gap-1"
        >
          View All
          <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="space-y-2 sm:space-y-3">
        {topAssets.map((asset, index) => (
          <Link
            key={asset.symbol}
            to="/trading"
            className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all group"
          >
            {/* Rank */}
            <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-bold shrink-0 ${
              index === 0 ? 'bg-warning/20 text-warning' :
              index === 1 ? 'bg-muted text-muted-foreground' :
              index === 2 ? 'bg-orange-500/20 text-orange-500' :
              'bg-secondary text-muted-foreground'
            }`}>
              {index + 1}
            </div>

            {/* Asset Icon & Info */}
            <CurrencyIcon symbol={asset.symbol} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs sm:text-sm text-foreground truncate">{asset.symbol}</p>
              <p className="text-[10px] text-muted-foreground truncate">{asset.name}</p>
            </div>

            {/* Price & Change */}
            <div className="text-right shrink-0">
              <p className="text-xs sm:text-sm font-mono text-foreground">
                ${formatPrice(asset.currentPrice, asset.type)}
              </p>
              <div className={`flex items-center justify-end gap-0.5 text-[10px] sm:text-xs ${
                asset.change24h >= 0 ? 'text-success' : 'text-destructive'
              }`}>
                {asset.change24h >= 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>{asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%</span>
              </div>
            </div>

            {/* Performance (if user has trades) - hide on very small screens */}
            {hasUserTrades && asset.trades > 0 && (
              <div className="text-right pl-2 border-l border-border/50 hidden sm:block shrink-0">
                <p className={`text-sm font-mono font-bold ${
                  asset.netPnL >= 0 ? 'text-success' : 'text-destructive'
                }`}>
                  {asset.netPnL >= 0 ? '+' : ''}${asset.netPnL.toFixed(0)}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {asset.winRate.toFixed(0)}% ({asset.trades})
                </p>
              </div>
            )}

            {/* Arrow */}
            <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 hidden sm:block" />
          </Link>
        ))}

        {topAssets.length === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            <Star className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No markets available</p>
          </div>
        )}
      </div>

      {/* Footer hint */}
      {!hasUserTrades && topAssets.length > 0 && (
        <p className="text-[10px] text-muted-foreground text-center mt-3">
          Start trading to see your personalized top performers
        </p>
      )}
    </div>
  );
};

export default TopAssetsWidget;
