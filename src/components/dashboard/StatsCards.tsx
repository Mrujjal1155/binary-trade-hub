import React from 'react';
import { Wallet, TrendingUp, BarChart3, Clock, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useDemoMode } from '@/contexts/DemoModeContext';

const StatsCards: React.FC = () => {
  const { wallet } = useAuth();
  const { trades, getOpenTrades, getClosedTrades } = useTrading();
  const { isDemo } = useDemoMode();

  const closedTrades = getClosedTrades();
  const wonTrades = closedTrades.filter(t => t.status === 'won');
  const winRate = closedTrades.length > 0 ? (wonTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = closedTrades.reduce((acc, t) => acc + (t.profit || (t.status === 'lost' ? -t.amount : 0)), 0);

  const balance = isDemo ? (wallet?.demo_balance || 0) : (wallet?.real_balance || 0);

  const stats = [
    {
      icon: Wallet,
      label: isDemo ? 'Demo Balance' : 'Real Balance',
      value: `$${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      change: isDemo ? 'Practice mode' : 'Live trading',
      changeType: 'neutral' as const,
      gradient: 'from-blue-500/20 to-cyan-500/20',
      iconBg: 'bg-blue-500/20',
      iconColor: 'text-blue-400',
      borderGlow: 'hover:shadow-blue-500/10',
    },
    {
      icon: TrendingUp,
      label: 'Total Profit',
      value: `${totalProfit >= 0 ? '+' : ''}$${Math.abs(totalProfit).toFixed(2)}`,
      change: `${wonTrades.length} winning trades`,
      changeType: totalProfit >= 0 ? 'positive' as const : 'negative' as const,
      gradient: totalProfit >= 0 ? 'from-emerald-500/20 to-green-500/20' : 'from-red-500/20 to-rose-500/20',
      iconBg: totalProfit >= 0 ? 'bg-emerald-500/20' : 'bg-red-500/20',
      iconColor: totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400',
      borderGlow: totalProfit >= 0 ? 'hover:shadow-emerald-500/10' : 'hover:shadow-red-500/10',
    },
    {
      icon: BarChart3,
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      change: `${closedTrades.length} total trades`,
      changeType: winRate >= 50 ? 'positive' as const : 'neutral' as const,
      gradient: 'from-amber-500/20 to-orange-500/20',
      iconBg: 'bg-amber-500/20',
      iconColor: 'text-amber-400',
      borderGlow: 'hover:shadow-amber-500/10',
    },
    {
      icon: Clock,
      label: 'Open Trades',
      value: getOpenTrades().length.toString(),
      change: 'Active positions',
      changeType: 'neutral' as const,
      gradient: 'from-violet-500/20 to-purple-500/20',
      iconBg: 'bg-violet-500/20',
      iconColor: 'text-violet-400',
      borderGlow: 'hover:shadow-violet-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-4">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={`relative overflow-hidden rounded-xl lg:rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-3 lg:p-5 transition-all duration-300 hover:border-border hover:shadow-lg ${stat.borderGlow} group`}
        >
          {/* Background gradient */}
          <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-50 group-hover:opacity-80 transition-opacity duration-300`} />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2 lg:mb-3">
              <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-lg lg:rounded-xl ${stat.iconBg} flex items-center justify-center`}>
                <stat.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${stat.iconColor}`} />
              </div>
              {stat.changeType === 'positive' && (
                <ArrowUpRight className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-emerald-400" />
              )}
              {stat.changeType === 'negative' && (
                <ArrowDownRight className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-red-400" />
              )}
            </div>
            <p className="text-[15px] lg:text-2xl font-bold text-foreground font-mono tracking-tight">{stat.value}</p>
            <p className="text-[10px] lg:text-xs text-muted-foreground mt-0.5">{stat.label}</p>
            <p className={`text-[9px] lg:text-xs mt-1.5 lg:mt-2 ${
              stat.changeType === 'positive' ? 'text-emerald-400' : 
              stat.changeType === 'negative' ? 'text-red-400' : 'text-muted-foreground'
            }`}>
              {stat.change}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;
