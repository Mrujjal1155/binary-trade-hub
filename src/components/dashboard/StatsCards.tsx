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
      iconBg: 'bg-blue-500/12',
      iconColor: 'text-blue-400',
      borderGlow: 'hover:border-blue-500/25 hover:shadow-blue-500/5',
    },
    {
      icon: TrendingUp,
      label: 'Total Profit',
      value: `${totalProfit >= 0 ? '+' : ''}$${Math.abs(totalProfit).toFixed(2)}`,
      change: `${wonCount} winning trades`,
      changeType: totalProfit >= 0 ? 'positive' as const : 'negative' as const,
      iconBg: totalProfit >= 0 ? 'bg-emerald-500/12' : 'bg-red-500/12',
      iconColor: totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400',
      borderGlow: totalProfit >= 0 ? 'hover:border-emerald-500/25 hover:shadow-emerald-500/5' : 'hover:border-red-500/25 hover:shadow-red-500/5',
    },
    {
      icon: BarChart3,
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      change: `${totalCount} total trades`,
      changeType: winRate >= 50 ? 'positive' as const : 'neutral' as const,
      iconBg: 'bg-amber-500/12',
      iconColor: 'text-amber-400',
      borderGlow: 'hover:border-amber-500/25 hover:shadow-amber-500/5',
    },
    {
      icon: Clock,
      label: 'Open Trades',
      value: openTradesCount.toString(),
      change: 'Active positions',
      changeType: 'neutral' as const,
      iconBg: 'bg-purple-500/12',
      iconColor: 'text-purple-400',
      borderGlow: 'hover:border-purple-500/25 hover:shadow-purple-500/5',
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
            className={`group relative overflow-hidden rounded-2xl border border-border/10 bg-card/50 backdrop-blur-sm p-3.5 lg:p-5 transition-all duration-300 hover:translate-y-[-2px] hover:shadow-xl ${stat.borderGlow}`}
          >
            {/* Top shine line */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
            
            <div className="relative">
              <div className="flex items-center justify-between mb-3 lg:mb-4">
                <div className={`w-9 h-9 lg:w-11 lg:h-11 rounded-xl ${stat.iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}>
                  <stat.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${stat.iconColor}`} />
                </div>
                {stat.changeType === 'positive' && (
                  <div className="flex items-center gap-0.5 px-2 py-1 rounded-lg bg-emerald-500/8 border border-emerald-500/15">
                    <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                  </div>
                )}
                {stat.changeType === 'negative' && (
                  <div className="flex items-center gap-0.5 px-2 py-1 rounded-lg bg-red-500/8 border border-red-500/15">
                    <ArrowDownRight className="w-3 h-3 text-red-400" />
                  </div>
                )}
              </div>
              <p className="text-[17px] lg:text-2xl font-bold text-foreground font-mono tracking-tight leading-none">{stat.value}</p>
              <p className="text-[10px] lg:text-xs text-muted-foreground mt-1 font-medium">{stat.label}</p>
              <p className={`text-[9px] lg:text-[10px] mt-2 font-medium ${
                stat.changeType === 'positive' ? 'text-emerald-400' : 
                stat.changeType === 'negative' ? 'text-red-400' : 'text-muted-foreground/50'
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
