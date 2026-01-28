import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, TrendingDown, Target, Trophy, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';

const Analytics: React.FC = () => {
  const { isAuthenticated, isLoading, wallet } = useAuth();
  const { trades } = useTrading();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  // Calculate statistics
  const closedTrades = trades.filter(t => t.status !== 'open');
  const wonTrades = closedTrades.filter(t => t.status === 'won');
  const lostTrades = closedTrades.filter(t => t.status === 'lost');
  const winRate = closedTrades.length > 0 ? (wonTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = wonTrades.reduce((sum, t) => sum + (t.profit || 0), 0);
  const totalLoss = lostTrades.reduce((sum, t) => sum + t.amount, 0);
  const netPnL = totalProfit - totalLoss;

  // Today's stats
  const today = new Date().toDateString();
  const todayTrades = closedTrades.filter(t => new Date(t.created_at).toDateString() === today);
  const todayWins = todayTrades.filter(t => t.status === 'won').length;
  const todayLosses = todayTrades.filter(t => t.status === 'lost').length;

  const stats = [
    { label: 'Total Trades', value: closedTrades.length, icon: Target, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Win Rate', value: `${winRate.toFixed(1)}%`, icon: Trophy, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Net P&L', value: `${netPnL >= 0 ? '+' : ''}$${netPnL.toFixed(2)}`, icon: TrendingUp, color: netPnL >= 0 ? 'text-success' : 'text-destructive', bg: netPnL >= 0 ? 'bg-success/10' : 'bg-destructive/10' },
    { label: 'Today Trades', value: todayTrades.length, icon: Calendar, color: 'text-warning', bg: 'bg-warning/10' },
  ];

  const PageContent = () => (
    <div className="space-y-4">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat, index) => (
          <div key={index} className="p-4 rounded-xl bg-card border border-border/50">
            <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Win/Loss Overview */}
      <div className="p-4 rounded-xl bg-card border border-border/50">
        <h3 className="font-semibold text-foreground mb-4">Performance Overview</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success" />
              <span className="text-sm text-foreground">Winning Trades</span>
            </div>
            <span className="font-mono font-semibold text-success">{wonTrades.length}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-destructive" />
              <span className="text-sm text-foreground">Losing Trades</span>
            </div>
            <span className="font-mono font-semibold text-destructive">{lostTrades.length}</span>
          </div>
          {closedTrades.length > 0 && (
            <div className="h-3 rounded-full bg-secondary overflow-hidden mt-2">
              <div 
                className="h-full bg-success transition-all duration-500"
                style={{ width: `${winRate}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Today's Performance */}
      <div className="p-4 rounded-xl bg-card border border-border/50">
        <h3 className="font-semibold text-foreground mb-4">Today's Performance</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 rounded-lg bg-success/10">
            <p className="text-2xl font-bold text-success">{todayWins}</p>
            <p className="text-xs text-muted-foreground">Wins</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-destructive/10">
            <p className="text-2xl font-bold text-destructive">{todayLosses}</p>
            <p className="text-xs text-muted-foreground">Losses</p>
          </div>
        </div>
      </div>

      {/* Balance Overview */}
      <div className="p-4 rounded-xl bg-card border border-border/50">
        <h3 className="font-semibold text-foreground mb-4">Account Balance</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
            <span className="text-sm text-muted-foreground">Real Balance</span>
            <span className="font-mono font-semibold text-foreground">
              ${(wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
            <span className="text-sm text-muted-foreground">Demo Balance</span>
            <span className="font-mono font-semibold text-foreground">
              ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Analytics</h1>
        </div>
      </header>

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20">
        <div className="p-4">
          <PageContent />
        </div>
        <TradingBottomNav />
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
            <p className="text-muted-foreground">Track your trading performance</p>
          </div>
          <div className="max-w-4xl">
            <PageContent />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Analytics;
