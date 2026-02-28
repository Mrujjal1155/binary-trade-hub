import React, { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import AppSidebar from '@/components/dashboard/AppSidebar';
import StatsCards from '@/components/dashboard/StatsCards';
import TradeHistory from '@/components/trading/TradeHistory';
import PerformanceChart from '@/components/dashboard/PerformanceChart';
import TopAssetsWidget from '@/components/dashboard/TopAssetsWidget';
import ReferralBalanceWidget from '@/components/dashboard/ReferralBalanceWidget';
import KYCPopup from '@/components/dashboard/KYCPopup';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';
import AccountLevelsDialog from '@/components/dashboard/AccountLevelsDialog';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  ArrowRight, 
  DollarSign, 
  ArrowDownToLine, 
  History, 
  Zap,
  ChevronRight,
  Copy,
  Trophy,
  Star,
  Flame,
  Hand,
  CheckCircle2
} from 'lucide-react';

const WELCOME_KEY = 'dashboard_welcome_shown';

const Dashboard: React.FC = () => {
  const { isAuthenticated, isAdmin, profile, wallet, isLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accountLevelsOpen, setAccountLevelsOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeFading, setWelcomeFading] = useState(false);
  const { currentLevel } = useCurrentAccountLevel();

  // Show welcome only once per login session
  useEffect(() => {
    if (!isLoading && isAuthenticated && !sessionStorage.getItem(WELCOME_KEY)) {
      sessionStorage.setItem(WELCOME_KEY, '1');
      setShowWelcome(true);
    }
  }, [isLoading, isAuthenticated]);

  const dismissWelcome = () => {
    setWelcomeFading(true);
    setTimeout(() => setShowWelcome(false), 400);
  };

  useEffect(() => {
    if (showWelcome && !welcomeFading) {
      const timer = setTimeout(() => dismissWelcome(), 4000);
      return () => clearTimeout(timer);
    }
  }, [showWelcome, welcomeFading]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-b-primary/40 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
        </div>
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
  const greeting = getGreeting();

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Dashboard" description="View your trading overview, performance stats and recent trades on Bitoria Option." path="/dashboard" noIndex />
      <KYCPopup />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6 max-w-[1400px] mx-auto">
          {/* Welcome Back Banner - Mobile */}
          {showWelcome && (
            <div className={`lg:hidden transition-all duration-400 ease-out ${welcomeFading ? 'opacity-0 -translate-y-2 scale-95 max-h-0' : 'opacity-100 translate-y-0 scale-100 max-h-24 animate-in slide-in-from-top-2 fade-in duration-500'}`}>
              <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 px-4 py-3">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-xl" />
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">Welcome back, {displayName}!</p>
                      <p className="text-[11px] text-muted-foreground">You're logged in successfully</p>
                    </div>
                  </div>
                  <button 
                    onClick={dismissWelcome} 
                    className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors"
                  >
                    <span className="text-xs">✕</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Welcome Section - Mobile Enhanced */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl lg:text-2xl font-extrabold text-foreground tracking-tight">
                {greeting}, <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">{displayName}</span> <Hand className="w-5 h-5 lg:w-6 lg:h-6 inline text-amber-400" />
              </h1>
              <div className="flex items-center gap-2 flex-wrap mt-1">
                <p className="text-sm text-muted-foreground">Here's your trading overview for today</p>
                {currentLevel && (
                  <button
                    onClick={() => setAccountLevelsOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border transition-all active:scale-95 no-underline text-[10px] font-bold shadow-sm"
                    style={{ 
                      borderColor: currentLevel.color + '60',
                      background: currentLevel.color + '15',
                      color: currentLevel.color,
                      boxShadow: `0 0 12px ${currentLevel.color}20`
                    }}
                  >
                    <Star className="w-3 h-3" />
                    {currentLevel.name}
                    {currentLevel.bonus_percentage > 0 && ` +${currentLevel.bonus_percentage}%`}
                  </button>
                )}
              </div>
              {/* Copy Trade CTA - hidden on mobile, shown below as full card */}
              {/* Desktop Copy Trade inline */}
              <div className="hidden lg:flex items-center gap-2 mt-1">
                <Link to="/copy-trading" className="relative inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/40 transition-all active:scale-95 no-underline group overflow-hidden shadow-[0_0_8px_rgba(245,158,11,0.2)]" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(234,88,12,0.18))' }}>
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-shimmer" />
                  <span className="relative z-10 text-[10px] font-extrabold text-red-400 animate-pulse"><Flame className="w-3 h-3 inline" /></span>
                  <span className="text-[10px] font-bold text-amber-300 relative z-10">Copy Trade</span>
                </Link>
              </div>
            </div>
            <div className="hidden lg:flex items-center gap-3">
              <Link to="/top">
                <Button variant="outline" className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300">
                  <Trophy className="w-4 h-4 mr-2" />
                  Leaderboard
                </Button>
              </Link>
              <Link to="/trading">
                <Button className="bg-gradient-to-r from-primary to-primary/80 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all">
                  <Zap className="w-4 h-4 mr-2" />
                  Start Trading
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats Cards */}
          <StatsCards />

          {/* Quick Trade CTA - Mobile */}
          <Link to="/trading" className="lg:hidden block">
            <div className="relative overflow-hidden rounded-2xl p-4 shadow-lg shadow-primary/25 bg-primary">
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-sm" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-sm" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-inner">
                    <Zap className="w-5 h-5 text-white drop-shadow-sm" />
                  </div>
                  <div>
                    <p className="text-white font-bold text-[15px] tracking-tight">Start Trading</p>
                    <p className="text-white/60 text-[11px]">Open trading terminal</p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                  <ChevronRight className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
          </Link>

          {/* Copy Trade CTA - Mobile */}
          <Link to="/copy-trading" className="lg:hidden block">
            <div className="relative overflow-hidden rounded-2xl p-4 shadow-lg border border-amber-500/30" style={{ background: 'linear-gradient(135deg, hsl(35, 92%, 33%), hsl(25, 90%, 38%))' }}>
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-sm" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-sm" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-inner">
                    <Copy className="w-5 h-5 text-white drop-shadow-sm" />
                  </div>
                  <div>
                    <p className="text-white font-bold text-[15px] tracking-tight flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-amber-300 animate-pulse" />
                      Copy Trade
                    </p>
                    <p className="text-white/60 text-[11px]">Auto-copy top traders & earn</p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
                  <ChevronRight className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
          </Link>

          {/* Quick Actions Grid */}
          <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-3.5 lg:p-6">
            <h3 className="text-sm lg:text-lg font-semibold mb-3 lg:mb-4 text-muted-foreground uppercase tracking-wider">Quick Actions</h3>
            <div className="grid grid-cols-4 lg:grid-cols-4 gap-2 lg:gap-3">
              {[
                { to: '/trading', icon: TrendingUp, label: 'Trade', gradient: 'from-blue-500/15 to-cyan-500/15', iconColor: 'text-blue-400', iconBg: 'bg-blue-500/15' },
                { to: '/wallet', icon: DollarSign, label: 'Deposit', gradient: 'from-emerald-500/15 to-green-500/15', iconColor: 'text-emerald-400', iconBg: 'bg-emerald-500/15' },
                { to: '/wallet', icon: ArrowDownToLine, label: 'Withdraw', gradient: 'from-amber-500/15 to-orange-500/15', iconColor: 'text-amber-400', iconBg: 'bg-amber-500/15' },
                { to: '/trades', icon: History, label: 'History', gradient: 'from-violet-500/15 to-purple-500/15', iconColor: 'text-violet-400', iconBg: 'bg-violet-500/15' },
              ].map((action) => (
                <Link 
                  key={action.label}
                  to={action.to} 
                  className="relative overflow-hidden p-3 lg:p-4 rounded-xl border border-border/40 active:scale-[0.95] transition-all duration-200 text-center group no-underline"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-50`} />
                  <div className="relative flex flex-col items-center gap-1.5">
                    <div className={`w-10 h-10 lg:w-11 lg:h-11 rounded-xl ${action.iconBg} flex items-center justify-center`}>
                      <action.icon className={`w-5 h-5 ${action.iconColor}`} />
                    </div>
                    <p className="font-medium text-[11px] lg:text-sm text-foreground">{action.label}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Top Assets */}
          <TopAssetsWidget />

          {/* Referral Bonus */}
          <ReferralBalanceWidget />

          {/* Leaderboard Widget */}
          <DashboardLeaderboardWidget />

          {/* Performance Chart */}
          <PerformanceChart />

          {/* Trade History */}
          <TradeHistory />

        </main>
      </div>

      <AccountLevelsDialog open={accountLevelsOpen} onOpenChange={setAccountLevelsOpen} />
    </div>
  );
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const rankConfig = [
  { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', label: '1' },
  { bg: 'bg-gray-400/20', text: 'text-gray-300', border: 'border-gray-400/30', label: '2' },
  { bg: 'bg-amber-600/20', text: 'text-amber-500', border: 'border-amber-600/30', label: '3' },
  { bg: 'bg-muted/40', text: 'text-muted-foreground', border: 'border-border/30', label: '4' },
  { bg: 'bg-muted/40', text: 'text-muted-foreground', border: 'border-border/30', label: '5' },
];

const DashboardLeaderboardWidget: React.FC = () => {
  const { data: entries } = useLeaderboard('daily');
  const top5 = (entries || []).slice(0, 5);

  if (top5.length === 0) return null;

  return (
    <div className="glass-card p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3 lg:mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-yellow-500/15 flex items-center justify-center">
            <Trophy className="w-4 h-4 lg:w-5 lg:h-5 text-yellow-400" />
          </div>
          <h3 className="text-sm lg:text-lg font-semibold text-foreground">Top Traders</h3>
        </div>
        <Link to="/top" className="text-[11px] lg:text-xs text-primary font-medium flex items-center gap-0.5 no-underline hover:underline">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="space-y-1.5 lg:space-y-3">
        {top5.map((entry, i) => {
          const rc = rankConfig[i] || rankConfig[4];
          return (
          <div key={entry.id} className="flex items-center gap-2 lg:gap-3 p-2 lg:p-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
            <div className={`w-6 h-6 lg:w-7 lg:h-7 rounded-full ${rc.bg} border ${rc.border} flex items-center justify-center flex-shrink-0`}>
              <span className={`text-[10px] lg:text-xs font-bold ${rc.text}`}>{rc.label}</span>
            </div>
            <div className="relative flex-shrink-0">
              {entry.avatar_url ? (
                <img src={entry.avatar_url} alt="" className="w-8 h-8 lg:w-9 lg:h-9 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-[10px] lg:text-xs font-bold text-primary">{entry.avatar_initials}</span>
                </div>
              )}
              {entry.country_code && (
                <img src={`https://flagcdn.com/16x12/${entry.country_code.toLowerCase()}.png`} alt="" className="absolute -bottom-0.5 -right-0.5 w-3.5 h-2.5 lg:w-4 lg:h-3 rounded-[2px] border border-background" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs lg:text-sm font-semibold text-foreground truncate">{entry.username}</p>
              <p className="text-[10px] lg:text-[11px] text-muted-foreground">{entry.win_rate.toFixed(0)}% · {entry.trades_count} trades</p>
            </div>
            <span className={`text-xs lg:text-sm font-bold font-mono ${entry.profit >= 0 ? 'text-emerald-400' : 'text-destructive'}`}>
              {entry.profit >= 0 ? '+' : '-'}${Math.abs(entry.profit).toLocaleString()}
            </span>
          </div>
          );
        })}
      </div>
    </div>
  );
};

export default Dashboard;
