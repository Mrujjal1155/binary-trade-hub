import React, { useState, useEffect, useRef } from 'react';
import { Navigate, Link } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminDashboardCharts from '@/components/admin/AdminDashboardCharts';
import RateLimitMonitorWidget from '@/components/admin/RateLimitMonitorWidget';
import OTCEngineHealthWidget from '@/components/admin/OTCEngineHealthWidget';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Bell, Users, TrendingUp, BarChart3, DollarSign, 
  Activity, Clock, ArrowUpRight, ArrowDownLeft,
  AlertCircle, Volume2, VolumeX
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAdminStats, useAdminUsers, useAdminTransactions, useAdminTrades } from '@/hooks/useAdminData';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminNotificationSound } from '@/hooks/useAdminNotificationSound';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const AdminDashboard: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { soundEnabled, toggleSound, playDepositSound, playWithdrawalSound, playNotificationSound } = useAdminNotificationSound();

  // Track previous counts for change detection
  const prevDepositCountRef = useRef<number | null>(null);
  const prevWithdrawalCountRef = useRef<number | null>(null);
  const prevKYCCountRef = useRef<number | null>(null);

  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: users, isLoading: usersLoading } = useAdminUsers();
  const { data: deposits } = useAdminTransactions('deposit');
  const { data: withdrawals } = useAdminTransactions('withdrawal');
  const { data: trades } = useAdminTrades();
  const { data: pendingKYCCount } = useQuery({
    queryKey: ['admin-pending-kyc-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('kyc_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');
      return count || 0;
    },
    refetchInterval: 30000,
  });

  const pendingDepositCount = deposits?.filter(d => d.status === 'pending').length || 0;
  const pendingWithdrawalCount = withdrawals?.filter(w => w.status === 'pending').length || 0;
  const allTransactions = [...(deposits || []), ...(withdrawals || [])];

  // Sound notification on new pending transactions
  useEffect(() => {
    // Skip on initial load
    if (prevDepositCountRef.current === null) {
      prevDepositCountRef.current = pendingDepositCount;
      return;
    }

    // New deposit detected
    if (pendingDepositCount > prevDepositCountRef.current) {
      playDepositSound();
      toast.success('New deposit request received!', {
        description: `${pendingDepositCount} pending deposits`,
        action: {
          label: 'View',
          onClick: () => window.location.href = '/admin/deposits'
        }
      });
    }

    prevDepositCountRef.current = pendingDepositCount;
  }, [pendingDepositCount, playDepositSound]);

  useEffect(() => {
    // Skip on initial load
    if (prevWithdrawalCountRef.current === null) {
      prevWithdrawalCountRef.current = pendingWithdrawalCount;
      return;
    }

    // New withdrawal detected
    if (pendingWithdrawalCount > prevWithdrawalCountRef.current) {
      playWithdrawalSound();
      toast.warning('New withdrawal request received!', {
        description: `${pendingWithdrawalCount} pending withdrawals`,
        action: {
          label: 'View',
          onClick: () => window.location.href = '/admin/withdrawals'
        }
      });
    }

    prevWithdrawalCountRef.current = pendingWithdrawalCount;
  }, [pendingWithdrawalCount, playWithdrawalSound]);

  // KYC notification
  useEffect(() => {
    if (prevKYCCountRef.current === null) {
      prevKYCCountRef.current = pendingKYCCount || 0;
      return;
    }

    if ((pendingKYCCount || 0) > prevKYCCountRef.current) {
      playNotificationSound();
      toast.info('New KYC submission received!', {
        description: `${pendingKYCCount} pending verifications`,
        action: {
          label: 'Review',
          onClick: () => window.location.href = '/admin/kyc'
        }
      });
    }

    prevKYCCountRef.current = pendingKYCCount || 0;
  }, [pendingKYCCount, playNotificationSound]);

  if (authLoading) {
    return (
      <div className="min-h-screen admin-layout flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-admin-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const recentUsers = users?.slice(0, 5) || [];
  const recentTrades = trades?.slice(0, 5) || [];

  const statCards = [
    {
      icon: Users,
      label: 'Total Users',
      value: stats?.totalUsers?.toLocaleString() || '0',
      change: `${stats?.blockedUsers || 0} blocked`,
      changeType: 'neutral' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      icon: Activity,
      label: 'Active Users',
      value: stats?.activeUsers?.toLocaleString() || '0',
      change: stats?.totalUsers ? `${((stats.activeUsers / stats.totalUsers) * 100).toFixed(1)}% of total` : '0%',
      changeType: 'positive' as const,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      icon: BarChart3,
      label: 'Total Trades',
      value: stats?.totalTrades?.toLocaleString() || '0',
      change: `${stats?.openTrades || 0} open`,
      changeType: 'positive' as const,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      icon: Clock,
      label: 'Pending Deposits',
      value: pendingDepositCount.toString(),
      change: 'Requires attention',
      changeType: pendingDepositCount > 0 ? 'warning' as const : 'neutral' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
      link: '/admin/deposits',
    },
    {
      icon: DollarSign,
      label: 'Total Deposits',
      value: `$${(stats?.totalDeposits || 0).toLocaleString()}`,
      change: 'Approved',
      changeType: 'positive' as const,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      icon: TrendingUp,
      label: 'Today Volume',
      value: `$${(stats?.todayVolume || 0).toLocaleString()}`,
      change: `$${(stats?.totalVolume || 0).toLocaleString()} total`,
      changeType: 'positive' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
  ];

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <h1 className="text-xl font-bold admin-gradient-text">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            {(pendingDepositCount > 0 || pendingWithdrawalCount > 0) && (
              <div className="flex items-center gap-2 text-warning">
                <AlertCircle className="w-4 h-4 animate-pulse" />
                <span className="text-sm">
                  {pendingDepositCount + pendingWithdrawalCount} pending transactions
                </span>
              </div>
            )}
            {/* Sound Toggle */}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={toggleSound}
              className={`text-admin-muted-foreground hover:text-admin-foreground ${soundEnabled ? 'text-success' : ''}`}
              title={soundEnabled ? 'Sound notifications enabled' : 'Sound notifications disabled'}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </Button>
            <Button variant="ghost" size="icon" className="relative text-admin-muted-foreground hover:text-admin-foreground">
              <Bell className="w-5 h-5" />
              {(pendingDepositCount + pendingWithdrawalCount) > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center animate-pulse">
                  {pendingDepositCount + pendingWithdrawalCount}
                </span>
              )}
            </Button>
          </div>
        </header>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
            {statsLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="admin-stat-card">
                  <Skeleton className="w-10 h-10 rounded-xl mb-4" />
                  <Skeleton className="h-7 w-20 mb-2" />
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))
            ) : (
              statCards.map((stat, index) => (
                <div key={index} className="admin-stat-card relative">
                  {stat.link && (
                    <Link to={stat.link} className="absolute inset-0 z-10" />
                  )}
                  <div className="flex items-center justify-between mb-3 lg:mb-4">
                    <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
                      <stat.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${stat.color}`} />
                    </div>
                  </div>
                  <p className="text-lg lg:text-2xl font-bold text-admin-foreground mb-0.5 lg:mb-1">{stat.value}</p>
                  <p className="text-xs lg:text-sm text-admin-muted-foreground">{stat.label}</p>
                  <p className={`text-[10px] lg:text-xs mt-1 lg:mt-2 ${
                    stat.changeType === 'positive' ? 'text-success' : 
                    stat.changeType === 'warning' ? 'text-warning' :
                    'text-admin-muted-foreground'
                  }`}>
                    {stat.change}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Pending Transactions Alert */}
          {(pendingDepositCount > 0 || pendingWithdrawalCount > 0) && (
            <div className="admin-card p-4 border-warning/20 bg-warning/5">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center animate-pulse">
                    <AlertCircle className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="font-medium text-admin-foreground">Pending Transactions</p>
                    <p className="text-sm text-admin-muted-foreground">
                      {pendingDepositCount} deposits and {pendingWithdrawalCount} withdrawals require review
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  {pendingDepositCount > 0 && (
                    <Link to="/admin/deposits" className="flex-1 md:flex-none">
                      <Button size="sm" className="w-full gap-1 bg-admin-primary hover:bg-admin-primary/90">
                        <ArrowUpRight className="w-4 h-4" />
                        Deposits ({pendingDepositCount})
                      </Button>
                    </Link>
                  )}
                  {pendingWithdrawalCount > 0 && (
                    <Link to="/admin/withdrawals" className="flex-1 md:flex-none">
                      <Button size="sm" variant="outline" className="w-full gap-1 border-admin-border">
                        <ArrowDownLeft className="w-4 h-4" />
                        Withdrawals ({pendingWithdrawalCount})
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Charts Section */}
          <AdminDashboardCharts 
            trades={trades || []}
            transactions={allTransactions}
            users={users || []}
          />

          {/* OTC Engine Health & Rate Limit */}
          <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
            <OTCEngineHealthWidget />
            <RateLimitMonitorWidget />
          </div>

          <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
            {/* Recent Users */}
            <div className="glass-card p-4 lg:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base lg:text-lg font-semibold text-foreground">Recent Users</h3>
                <Link to="/admin/users">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              </div>
              <div className="space-y-2 lg:space-y-3">
                {usersLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-8 h-8 rounded-full" />
                        <div>
                          <Skeleton className="h-4 w-24 mb-1" />
                          <Skeleton className="h-3 w-32" />
                        </div>
                      </div>
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  ))
                ) : recentUsers.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No users yet</p>
                ) : (
                  recentUsers.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-sm font-medium text-primary">
                            {user.full_name?.charAt(0) || user.email?.charAt(0) || '?'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{user.full_name || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>
                      <Badge 
                        variant="outline"
                        className={user.is_blocked 
                          ? 'bg-destructive/10 text-destructive border-destructive/20' 
                          : 'bg-success/10 text-success border-success/20'
                        }
                      >
                        {user.is_blocked ? 'Blocked' : 'Active'}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Trades */}
            <div className="glass-card p-4 lg:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base lg:text-lg font-semibold text-foreground">Recent Trades</h3>
                <Link to="/admin/trades">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              </div>
              <div className="space-y-2 lg:space-y-3">
                {recentTrades.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">No trades yet</p>
                ) : (
                  recentTrades.map((trade) => (
                    <div key={trade.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          trade.direction === 'call' ? 'bg-success/10' : 'bg-destructive/10'
                        }`}>
                          <span className={`text-xs font-bold ${
                            trade.direction === 'call' ? 'text-success' : 'text-destructive'
                          }`}>
                            {trade.direction === 'call' ? '↑' : '↓'}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{trade.market_symbol}</p>
                          <p className="text-xs text-muted-foreground">
                            ${trade.amount} • {trade.is_demo ? 'Demo' : 'Real'}
                          </p>
                        </div>
                      </div>
                      <Badge 
                        variant="outline"
                        className={
                          trade.status === 'won' ? 'bg-success/10 text-success border-success/20' :
                          trade.status === 'lost' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                          'bg-primary/10 text-primary border-primary/20'
                        }
                      >
                        {trade.status?.charAt(0).toUpperCase() + (trade.status?.slice(1) || '')}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
