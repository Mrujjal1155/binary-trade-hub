import React from 'react';
import { Wallet, TrendingUp, BarChart3, Clock, ArrowUpRight, ArrowDownRight, Eye } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Skeleton } from '@/components/ui/skeleton';

const StatsCards: React.FC = () => {
  const { wallet, isLoading } = useAuth();
  const { trades, getOpenTrades, getClosedTrades } = useTrading();
  const { isDemo } = useDemoMode();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {/* Demo badge skeleton */}
        <Skeleton className="h-8 w-32 rounded-full" />
        <div className="grid grid-cols-2 gap-3 lg:gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/30 bg-card/50 p-4">
              <Skeleton className="w-9 h-9 rounded-xl mb-3" />
              <Skeleton className="h-6 w-24 mb-1" />
              <Skeleton className="h-3 w-16 mb-2" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const closedTrades = getClosedTrades();
  const wonTrades = closedTrades.filter(t => t.status === 'won');
  const winRate = closedTrades.length > 0 ? (wonTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = closedTrades.reduce((acc, t) => acc + (t.profit || (t.status === 'lost' ? -t.amount : 0)), 0);
  const balance = isDemo ? (wallet?.demo_balance || 0) : (wallet?.real_balance || 0);
  const openTradesCount = getOpenTrades().length;

  const stats = [
    {
      icon: Wallet,
      label: isDemo ? 'Demo Balance' : 'Real Balance',
      value: `$${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      change: isDemo ? 'Practice mode' : 'Live trading',
      changeType: 'neutral' as const,
      iconBg: 'bg-blue-500/15',
      iconColor: 'text-blue-400',
    },
    {
      icon: TrendingUp,
      label: 'Total Profit',
      value: `${totalProfit >= 0 ? '+' : ''}$${Math.abs(totalProfit).toFixed(2)}`,
      change: `${wonTrades.length} winning trades`,
      changeType: totalProfit >= 0 ? 'positive' as const : 'negative' as const,
      iconBg: totalProfit >= 0 ? 'bg-emerald-500/15' : 'bg-red-500/15',
      iconColor: totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400',
    },
    {
      icon: BarChart3,
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      change: `${closedTrades.length} total trades`,
      changeType: winRate >= 50 ? 'positive' as const : 'neutral' as const,
      iconBg: 'bg-amber-500/15',
      iconColor: 'text-amber-400',
    },
    {
      icon: Clock,
      label: 'Open Trades',
      value: openTradesCount.toString(),
      change: 'Active positions',
      changeType: 'neutral' as const,
      iconBg: 'bg-violet-500/15',
      iconColor: 'text-violet-400',
    },
  ];

  return (
    <div className="space-y-3">
      {/* Demo Mode Badge */}
      {isDemo && (
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/15 border border-blue-500/30">
            <Eye className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">Demo Mode</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="group relative rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm p-3.5 lg:p-5 transition-all duration-200 hover:border-border/60 hover:translate-y-[-1px] hover:shadow-md"
          >
            <div className="flex items-center justify-between mb-2.5 lg:mb-3">
              <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl ${stat.iconBg} flex items-center justify-center`}>
                <stat.icon className={`w-4.5 h-4.5 lg:w-5 lg:h-5 ${stat.iconColor}`} />
              </div>
              {stat.changeType === 'positive' && (
                <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                </div>
              )}
              {stat.changeType === 'negative' && (
                <div className="w-6 h-6 rounded-full bg-red-500/10 flex items-center justify-center">
                  <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                </div>
              )}
            </div>
            <p className="text-[15px] lg:text-2xl font-bold text-foreground font-mono tracking-tight leading-tight">{stat.value}</p>
            <p className="text-[10px] lg:text-xs text-muted-foreground mt-0.5 font-medium">{stat.label}</p>
            <p className={`text-[9px] lg:text-[11px] mt-1.5 ${
              stat.changeType === 'positive' ? 'text-emerald-400' : 
              stat.changeType === 'negative' ? 'text-red-400' : 'text-muted-foreground/70'
            }`}>
              {stat.change}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsCards;
