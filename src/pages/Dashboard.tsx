import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
import StatsCards from '@/components/dashboard/StatsCards';
import TradeHistory from '@/components/trading/TradeHistory';
import PerformanceChart from '@/components/dashboard/PerformanceChart';
import TopAssetsWidget from '@/components/dashboard/TopAssetsWidget';
import ReferralBalanceWidget from '@/components/dashboard/ReferralBalanceWidget';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { TrendingUp, ArrowRight, DollarSign, ArrowDownToLine, History } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { isAuthenticated, isAdmin, profile, wallet, isLoading } = useAuth();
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

  if (isAdmin) {
    return <Navigate to="/admin" />;
  }

  const displayName = profile?.full_name?.split(' ')[0] || 'Trader';

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      {/* Main Content */}
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Desktop Welcome Header */}
          <div className="hidden lg:flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
              <p className="text-muted-foreground">Welcome back, {displayName}! Here's your trading overview.</p>
            </div>
            <Link to="/trading">
              <Button className="bg-gradient-to-r from-primary to-primary/80">
                <TrendingUp className="w-4 h-4 mr-2" />
                Start Trading
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Mobile Welcome */}
          <div className="lg:hidden">
            <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Welcome back, {displayName}!</p>
          </div>

          <StatsCards />

          {/* Quick Trade Button - Mobile */}
          <Link to="/trading" className="lg:hidden block">
            <Button className="w-full h-14 text-base bg-gradient-to-r from-primary to-primary/80">
              <TrendingUp className="w-5 h-5 mr-2" />
              Start Trading
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>

          {/* Performance Chart - Full Width */}
          <PerformanceChart />

          <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
            <TradeHistory />
            <div className="space-y-4 lg:space-y-6">
              <ReferralBalanceWidget />
              <TopAssetsWidget />
            </div>
          </div>

          {/* Quick Actions */}
          <div className="glass-card p-4 lg:p-6">
            <h3 className="text-base lg:text-lg font-semibold mb-4 text-foreground">Quick Actions</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
              <Link to="/trading" className="p-4 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 active:scale-[0.98] transition-all text-center touch-target">
                <TrendingUp className="w-6 h-6 lg:w-8 lg:h-8 text-primary mx-auto mb-2" />
                <p className="font-medium text-sm lg:text-base text-foreground">Trade Now</p>
                <p className="text-[10px] lg:text-xs text-muted-foreground">Open terminal</p>
              </Link>
              <Link to="/wallet" className="p-4 rounded-xl bg-success/10 border border-success/20 hover:bg-success/20 active:scale-[0.98] transition-all text-center touch-target">
                <DollarSign className="w-6 h-6 lg:w-8 lg:h-8 text-success mx-auto mb-2" />
                <p className="font-medium text-sm lg:text-base text-foreground">Deposit</p>
                <p className="text-[10px] lg:text-xs text-muted-foreground">Add funds</p>
              </Link>
              <Link to="/wallet" className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 active:scale-[0.98] transition-all text-center touch-target">
                <ArrowDownToLine className="w-6 h-6 lg:w-8 lg:h-8 text-amber-500 mx-auto mb-2" />
                <p className="font-medium text-sm lg:text-base text-foreground">Withdraw</p>
                <p className="text-[10px] lg:text-xs text-muted-foreground">Cash out</p>
              </Link>
              <Link to="/history" className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 active:scale-[0.98] transition-all text-center touch-target">
                <History className="w-6 h-6 lg:w-8 lg:h-8 text-cyan-500 mx-auto mb-2" />
                <p className="font-medium text-sm lg:text-base text-foreground">History</p>
                <p className="text-[10px] lg:text-xs text-muted-foreground">View trades</p>
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
