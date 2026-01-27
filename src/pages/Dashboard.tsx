import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import DashboardSidebar from '@/components/dashboard/DashboardSidebar';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import StatsCards from '@/components/dashboard/StatsCards';
import TradeHistory from '@/components/trading/TradeHistory';
import MobileBottomNav from '@/components/mobile/MobileBottomNav';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { TrendingUp, ArrowRight, Wallet, BarChart3, DollarSign } from 'lucide-react';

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
    <div className="min-h-screen bg-background pb-32 lg:pb-0">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <DashboardSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>
      
      <div className={`transition-all duration-300 lg:${sidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* Desktop Header */}
        <div className="hidden lg:block">
          <DashboardHeader onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        </div>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-card/95 backdrop-blur-xl border-b border-border/50">
          <div className="flex items-center justify-between px-4 py-3">
            <div>
              <h1 className="text-lg font-bold text-foreground">Dashboard</h1>
              <p className="text-xs text-muted-foreground">Welcome back, {displayName}!</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10">
              <Wallet className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold font-mono text-foreground">
                ${wallet?.demo_balance?.toLocaleString() || '0'}
              </span>
            </div>
          </div>
        </header>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Desktop Welcome Header */}
          <div className="hidden lg:flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
              <p className="text-muted-foreground">Welcome back! Here's your trading overview.</p>
            </div>
            <Link to="/trading">
              <Button className="bg-gradient-to-r from-primary to-primary/80">
                <TrendingUp className="w-4 h-4 mr-2" />
                Start Trading
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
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

          <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
            <TradeHistory />
            
            {/* Quick Actions */}
            <div className="glass-card p-4 lg:p-6">
              <h3 className="text-base lg:text-lg font-semibold mb-4 text-foreground">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-3 lg:gap-4">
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
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};

export default Dashboard;
