import React from 'react';
import { Wallet, TrendingUp, BarChart3, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

const StatsCards: React.FC = () => {
  const { wallet } = useAuth();
  const { trades, getOpenTrades, getClosedTrades } = useTrading();

  const closedTrades = getClosedTrades();
  const wonTrades = closedTrades.filter(t => t.status === 'won');
  const winRate = closedTrades.length > 0 ? (wonTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = closedTrades.reduce((acc, t) => acc + (t.profit || (t.status === 'lost' ? -t.amount : 0)), 0);

  const stats = [
    {
      icon: Wallet,
      label: 'Demo Balance',
      value: `$${wallet?.demo_balance?.toLocaleString() || '0'}`,
      change: '+$500 today',
      changeType: 'positive' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      icon: TrendingUp,
      label: 'Total Profit',
      value: `${totalProfit >= 0 ? '+' : ''}$${totalProfit.toFixed(2)}`,
      change: `${wonTrades.length} winning trades`,
      changeType: totalProfit >= 0 ? 'positive' as const : 'negative' as const,
      color: totalProfit >= 0 ? 'text-success' : 'text-destructive',
      bg: totalProfit >= 0 ? 'bg-success/10' : 'bg-destructive/10',
    },
    {
      icon: BarChart3,
      label: 'Win Rate',
      value: `${winRate.toFixed(1)}%`,
      change: `${closedTrades.length} total trades`,
      changeType: winRate >= 50 ? 'positive' as const : 'neutral' as const,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      icon: Clock,
      label: 'Open Trades',
      value: getOpenTrades().length.toString(),
      change: 'Active positions',
      changeType: 'neutral' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      {stats.map((stat, index) => (
        <div key={index} className="stat-card">
          <div className="flex items-center justify-between mb-3 lg:mb-4">
            <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
              <stat.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${stat.color}`} />
            </div>
          </div>
          <p className="text-lg lg:text-2xl font-bold text-foreground mb-0.5 lg:mb-1">{stat.value}</p>
          <p className="text-xs lg:text-sm text-muted-foreground">{stat.label}</p>
          <p className={`text-[10px] lg:text-xs mt-1 lg:mt-2 ${
            stat.changeType === 'positive' ? 'text-success' : 
            stat.changeType === 'negative' ? 'text-destructive' : 'text-muted-foreground'
          }`}>
            {stat.change}
          </p>
        </div>
      ))}
    </div>
  );
};

export default StatsCards;
