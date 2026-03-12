import React from 'react';
import { Wallet, TrendingUp, BarChart3, Clock, ArrowUpRight, ArrowDownRight, Eye } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const StatsCards: React.FC = () => {
  const { wallet, isLoading, user } = useAuth();
  const { getOpenTrades } = useTrading();
  const { isDemo } = useDemoMode();

  // Query accurate stats from database
  const { data: tradeStats } = useQuery({
    queryKey: ['trade-stats', user?.id, isDemo],
    queryFn: async () => {
      if (!user) return { totalProfit: 0, wonCount: 0, totalCount: 0 };
      
      const { data, error } = await supabase
        .from('trades')
        .select('status, amount, profit')
        .eq('user_id', user.id)
        .eq('is_demo', isDemo)
        .in('status', ['won', 'lost']);

      if (error) throw error;

      const trades = data || [];
      const wonTrades = trades.filter(t => t.status === 'won');
      const totalProfit = trades.reduce((acc, t) => {
        if (t.status === 'won') return acc + (Number(t.profit) || 0);
        if (t.status === 'lost') return acc - Number(t.amount);
        return acc;
      }, 0);

      return {
        totalProfit,
        wonCount: wonTrades.length,
        totalCount: trades.length,
      };
    },
    enabled: !!user,
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-32 rounded-full" />
        <div className="grid grid-cols-2 gap-3 lg:gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/20 bg-card/60 p-4">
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

  const totalProfit = tradeStats?.totalProfit || 0;
  const wonCount = tradeStats?.wonCount || 0;
  const totalCount = tradeStats?.totalCount || 0;
  const winRate = totalCount > 0 ? (wonCount / totalCount) * 100 : 0;
  const balance = isDemo ? (wallet?.demo_balance || 0) : (wallet?.real_balance || 0);
  const openTradesCount = getOpenTrades().length;

  const stats = [
    {
      icon: Wallet,
      label: isDemo ? 'Demo Balance' : 'Real Balance',
      value: `$${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      change: isDemo ? 'Practice mode' : 'Live trading',
      changeType: 'neutral' as const,
      accent: 'from-blue-500/20 to-cyan-500/10',
      accentBorder: 'border-blue-500/15',
      iconColor: 'text-blue-400',
    },
    {
      icon: TrendingUp,
      label: 'Total Profit',
      value: `${totalProfit >= 0 ? '+' : ''}$${Math.abs(totalProfit).toFixed(2)}`,
      change: `${wonTrades.length} winning trades`,
      changeType: totalProfit >= 0 ? 'positive' as const : 'negative' as const,
      accent: totalProfit >= 0 ? 'from-emerald-500/20 to-green-500/10' : 'from-red-500/20 to-rose-500/10',
      accentBorder: totalProfit >= 0 ? 'border-emerald-500/15' : 'border-red-500/15',
      iconColor: totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400',
    },
    {
      icon: BarChart3,
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      change: `${closedTrades.length} total trades`,
      changeType: winRate >= 50 ? 'positive' as const : 'neutral' as const,
      accent: 'from-amber-500/20 to-yellow-500/10',
      accentBorder: 'border-amber-500/15',
      iconColor: 'text-amber-400',
    },
    {
      icon: Clock,
      label: 'Open Trades',
      value: openTradesCount.toString(),
      change: 'Active positions',
      changeType: 'neutral' as const,
      accent: 'from-purple-500/20 to-violet-500/10',
      accentBorder: 'border-purple-500/15',
      iconColor: 'text-purple-400',
    },
  ];

  return (
    <div className="space-y-3">
      {/* Demo Mode Badge */}
      {isDemo && (
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20">
            <Eye className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">Demo Mode</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
        {stats.map((stat, index) => (
          <div
            key={index}
            className={`group relative overflow-hidden rounded-2xl border ${stat.accentBorder} bg-card/60 backdrop-blur-sm p-3.5 lg:p-5 transition-all duration-300 hover:translate-y-[-2px] hover:shadow-lg hover:shadow-primary/5`}
          >
            {/* Subtle gradient overlay */}
            <div className={`absolute inset-0 bg-gradient-to-br ${stat.accent} opacity-60 pointer-events-none`} />
            
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-background/40 border border-border/20 flex items-center justify-center`}>
                  <stat.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${stat.iconColor}`} />
                </div>
                {stat.changeType === 'positive' && (
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/10">
                    <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                  </div>
                )}
                {stat.changeType === 'negative' && (
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-red-500/10">
                    <ArrowDownRight className="w-3 h-3 text-red-400" />
                  </div>
                )}
              </div>
              <p className="text-[15px] lg:text-xl font-bold text-foreground font-mono tracking-tight leading-tight">{stat.value}</p>
              <p className="text-[10px] lg:text-xs text-muted-foreground mt-0.5 font-medium">{stat.label}</p>
              <p className={`text-[9px] lg:text-[10px] mt-1.5 font-medium ${
                stat.changeType === 'positive' ? 'text-emerald-400' : 
                stat.changeType === 'negative' ? 'text-red-400' : 'text-muted-foreground/60'
              }`}>
                {stat.change}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsCards;
