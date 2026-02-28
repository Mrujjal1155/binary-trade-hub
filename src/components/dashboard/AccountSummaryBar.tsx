import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Wallet, TrendingUp, BarChart3, Clock } from 'lucide-react';

const AccountSummaryBar: React.FC = () => {
  const { wallet } = useAuth();
  const { getOpenTrades, getClosedTrades } = useTrading();
  const { isDemo } = useDemoMode();

  const balance = isDemo ? (wallet?.demo_balance || 0) : (wallet?.real_balance || 0);
  const closedTrades = getClosedTrades();
  const wonTrades = closedTrades.filter(t => t.status === 'won');
  const winRate = closedTrades.length > 0 ? (wonTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = closedTrades.reduce((acc, t) => acc + (t.profit || (t.status === 'lost' ? -t.amount : 0)), 0);
  const openCount = getOpenTrades().length;

  const items = [
    { icon: Wallet, label: 'Balance', value: `$${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, color: 'text-blue-400' },
    { icon: TrendingUp, label: "Today's P&L", value: `${totalProfit >= 0 ? '+' : ''}$${Math.abs(totalProfit).toFixed(2)}`, color: totalProfit >= 0 ? 'text-emerald-400' : 'text-destructive' },
    { icon: BarChart3, label: 'Win Rate', value: `${winRate.toFixed(0)}%`, color: 'text-amber-400' },
    { icon: Clock, label: 'Open', value: openCount.toString(), color: 'text-violet-400' },
  ];

  return (
    <div className="hidden lg:flex items-center gap-1 rounded-2xl border border-border/20 bg-card/30 backdrop-blur-sm p-1.5 divide-x divide-border/20">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2 px-4 py-1.5">
          <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
          <span className="text-[10px] text-muted-foreground font-medium">{item.label}</span>
          <span className={`text-xs font-bold font-mono ${item.color}`}>{item.value}</span>
        </div>
      ))}
    </div>
  );
};

export default AccountSummaryBar;
