import React, { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import AppSidebar from '@/components/dashboard/AppSidebar';
import StatsCards from '@/components/dashboard/StatsCards';
import TradeHistory from '@/components/trading/TradeHistory';
import PerformanceChart from '@/components/dashboard/PerformanceChart';
import TopAssetsWidget from '@/components/dashboard/TopAssetsWidget';
import OpenTradesPreview from '@/components/dashboard/OpenTradesPreview';
import KYCPopup from '@/components/dashboard/KYCPopup';
import MarketTicker from '@/components/dashboard/MarketTicker';
import AccountSummaryBar from '@/components/dashboard/AccountSummaryBar';
import ReferralBalanceWidget from '@/components/dashboard/ReferralBalanceWidget';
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
  Hand,
  CheckCircle2,
  Wallet,
  Share2,
  ArrowLeftRight,
  HeadphonesIcon,
  MoreHorizontal,
  Swords,
  Signal,
  BarChart3,
  UsersRound
} from 'lucide-react';

const WELCOME_KEY = 'dashboard_welcome_shown';

const Dashboard: React.FC = () => {
  const { isAuthenticated, isAdmin, profile, wallet, isLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accountLevelsOpen, setAccountLevelsOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [welcomeFading, setWelcomeFading] = useState(false);
  const { currentLevel } = useCurrentAccountLevel();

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
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" />;
  if (isAdmin) return <Navigate to="/admin" />;

  const displayName = profile?.full_name?.split(' ')[0] || 'Trader';
  const greeting = getGreeting();

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Dashboard" description="View your trading overview, performance stats and recent trades on Bitoria Option." path="/dashboard" noIndex />
      <KYCPopup />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      
      <div className={`transition-all duration-300 pt-16 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-5 max-w-[1400px] mx-auto">
          
          {/* Market Ticker */}
          <div className="animate-fade-in">
            <MarketTicker />
          </div>

          {/* Welcome Banner */}
          {showWelcome && (
            <div className={`lg:hidden transition-all duration-400 ease-out ${welcomeFading ? 'opacity-0 -translate-y-2 scale-95 max-h-0' : 'opacity-100 translate-y-0 scale-100 max-h-24 animate-in slide-in-from-top-2 fade-in duration-500'}`}>
              <div className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">Welcome back, {displayName}!</p>
                      <p className="text-[11px] text-muted-foreground">You're logged in successfully</p>
                    </div>
                  </div>
                  <button onClick={dismissWelcome} className="p-1.5 rounded-lg hover:bg-muted/50 text-muted-foreground">
                    <span className="text-xs">✕</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Header Section */}
          <div className="flex items-start justify-between gap-3 lg:flex-row lg:items-center animate-fade-in" style={{ animationDelay: '50ms' }}>
            <div className="flex-1">
              <h1 className="text-xl lg:text-2xl font-extrabold text-foreground tracking-tight">
                {greeting}, <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">{displayName}</span> <Hand className="w-5 h-5 lg:w-6 lg:h-6 inline text-amber-400" />
              </h1>
              <div className="flex items-center gap-2 flex-wrap mt-1">
                <p className="text-xs lg:text-sm text-muted-foreground">Here's your trading overview</p>
                {currentLevel && (
                  <button
                    onClick={() => setAccountLevelsOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-all active:scale-95 text-[10px] font-bold"
                    style={{ 
                      borderColor: currentLevel.color + '40',
                      background: currentLevel.color + '10',
                      color: currentLevel.color,
                    }}
                  >
                    <Star className="w-3 h-3" />
                    {currentLevel.name}
                    {currentLevel.bonus_percentage > 0 && ` +${currentLevel.bonus_percentage}%`}
                  </button>
                )}
              </div>
            </div>

            {/* Copy Trade Highlight Button - Mobile */}
            <Link to="/copy-trading" className="lg:hidden shrink-0 mt-0.5">
              <div className="relative overflow-hidden rounded-xl pl-3 pr-14 py-2.5 border border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-orange-500/10 active:scale-95 transition-all shadow-[0_0_12px_rgba(245,158,11,0.15)]">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-400/8 to-transparent animate-shimmer" />
                <div className="absolute top-0 right-0 flex items-center gap-0.5 px-1.5 py-[3px] rounded-bl-lg bg-emerald-500 z-20">
                  <Zap className="w-2.5 h-2.5 text-white" />
                  <span className="text-[7px] font-extrabold text-white uppercase tracking-wide">Hot</span>
                </div>
                <div className="relative flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <UsersRound className="w-4 h-4 text-amber-400" />
                  </div>
                  <span className="text-[11px] font-bold text-amber-300">Copy Trade</span>
                </div>
              </div>
            </Link>

            {/* Desktop buttons */}
            <div className="hidden lg:flex items-center gap-3">
              <Link to="/copy-trading">
                <Button variant="outline" className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 rounded-xl">
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Trade
                </Button>
              </Link>
              <Link to="/trading">
                <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/15 rounded-xl transition-all">
                  <Zap className="w-4 h-4 mr-2" />
                  Start Trading
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Account Summary Bar - Desktop */}
          <AccountSummaryBar />

          {/* Stats Cards */}
          <div className="animate-fade-in" style={{ animationDelay: '100ms' }}>
            <StatsCards />
          </div>

          {/* Primary CTA - Mobile: Start Trading */}
          <Link to="/trading" className="lg:hidden block">
            <div className="relative overflow-hidden rounded-2xl p-4 bg-primary transition-all active:scale-[0.98] shadow-lg shadow-primary/20">
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-primary-foreground font-bold text-[15px] tracking-tight">Start Trading</p>
                    <p className="text-primary-foreground/50 text-[11px]">Open trading terminal</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-primary-foreground/70" />
              </div>
            </div>
          </Link>

          {/* Quick Actions Grid */}
          <div className="animate-fade-in" style={{ animationDelay: '150ms' }}>
            <QuickActionsGrid />
          </div>

          {/* Top Assets */}
          <div className="animate-fade-in" style={{ animationDelay: '200ms' }}>
            <TopAssetsWidget />
          </div>

          {/* Two Column Layout for Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 animate-fade-in" style={{ animationDelay: '250ms' }}>
            <PerformanceChart />
            <DashboardLeaderboardWidget />
          </div>

          {/* Referral Widget */}
          <div className="animate-fade-in" style={{ animationDelay: '300ms' }}>
            <ReferralBalanceWidget />
          </div>

          {/* Trade History */}
          <div className="animate-fade-in" style={{ animationDelay: '350ms' }}>
            <TradeHistory />
          </div>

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

const allActions = [
  { to: '/wallet', icon: Wallet, label: 'Wallet', iconColor: 'text-blue-400' },
  { to: '/referral', icon: Share2, label: 'Referral', iconColor: 'text-amber-400' },
  { to: '/trades', icon: History, label: 'Trade History', iconColor: 'text-violet-400' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transaction', iconColor: 'text-cyan-400' },
  { to: '/wallet', icon: DollarSign, label: 'Deposit', iconColor: 'text-emerald-400' },
  { to: '/wallet', icon: ArrowDownToLine, label: 'Withdraw', iconColor: 'text-orange-400' },
  { to: '/copy-trading', icon: Copy, label: 'Copy Trade', iconColor: 'text-amber-400' },
  { to: '/support', icon: HeadphonesIcon, label: 'Support', iconColor: 'text-pink-400' },
  { to: '/tournaments', icon: Swords, label: 'Tournaments', iconColor: 'text-yellow-400' },
  { to: '/signals', icon: Signal, label: 'Signals', iconColor: 'text-emerald-400' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics', iconColor: 'text-indigo-400' },
];

const QuickActionsGrid: React.FC = () => {
  const [showAll, setShowAll] = useState(false);
  const visibleCount = 8;
  const needsMore = allActions.length > visibleCount;
  const displayActions = showAll ? allActions : allActions.slice(0, visibleCount);

  return (
    <div className="rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm px-2 py-4 lg:p-5">
      <div className="grid grid-cols-4 gap-y-5 lg:gap-y-4 lg:gap-x-3">
        {displayActions.map((action) => (
          <Link
            key={action.label}
            to={action.to}
            className="flex flex-col items-center gap-2 active:scale-[0.93] transition-all duration-150 no-underline group"
          >
            <div className="w-[46px] h-[46px] lg:w-14 lg:h-14 rounded-2xl bg-muted/30 border border-border/20 flex items-center justify-center transition-all duration-200 group-hover:shadow-md group-hover:border-border/40 group-hover:scale-105">
              <action.icon className={`w-[22px] h-[22px] lg:w-6 lg:h-6 ${action.iconColor}`} strokeWidth={1.8} />
            </div>
            <p className="font-medium text-[10px] lg:text-xs text-muted-foreground text-center leading-tight max-w-[64px]">{action.label}</p>
          </Link>
        ))}

        {needsMore && !showAll && (
          <button
            onClick={() => setShowAll(true)}
            className="flex flex-col items-center gap-2 active:scale-[0.93] transition-all duration-150"
          >
            <div className="w-[46px] h-[46px] lg:w-14 lg:h-14 rounded-2xl bg-muted/30 border border-border/20 flex items-center justify-center">
              <MoreHorizontal className="w-[22px] h-[22px] lg:w-6 lg:h-6 text-muted-foreground" strokeWidth={1.8} />
            </div>
            <p className="font-medium text-[10px] lg:text-xs text-muted-foreground text-center leading-tight">More</p>
          </button>
        )}
      </div>
    </div>
  );
};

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
    <div className="rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-yellow-500/12 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-yellow-400" />
          </div>
          <h3 className="text-sm lg:text-base font-semibold text-foreground">Top Traders</h3>
        </div>
        <Link to="/top" className="text-[11px] text-primary font-medium flex items-center gap-0.5 no-underline hover:underline">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="space-y-1.5">
        {top5.map((entry, i) => {
          const rc = rankConfig[i] || rankConfig[4];
          return (
            <div key={entry.id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-muted/20 transition-colors">
              <div className={`w-6 h-6 rounded-full ${rc.bg} border ${rc.border} flex items-center justify-center shrink-0`}>
                <span className={`text-[10px] font-bold ${rc.text}`}>{rc.label}</span>
              </div>
              <div className="relative shrink-0">
                {entry.avatar_url ? (
                  <img src={entry.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-primary">{entry.avatar_initials}</span>
                  </div>
                )}
                {entry.country_code && (
                  <img src={`https://flagcdn.com/16x12/${entry.country_code.toLowerCase()}.png`} alt="" className="absolute -bottom-0.5 -right-0.5 w-3.5 h-2.5 rounded-[2px] border border-background" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{entry.username}</p>
                <p className="text-[10px] text-muted-foreground">{entry.win_rate.toFixed(0)}% · {entry.trades_count} trades</p>
              </div>
              <span className={`text-xs font-bold font-mono ${entry.profit >= 0 ? 'text-emerald-400' : 'text-destructive'}`}>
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
