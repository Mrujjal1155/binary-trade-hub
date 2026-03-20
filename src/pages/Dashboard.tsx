import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import AppSidebar from '@/components/dashboard/AppSidebar';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import StatsCards from '@/components/dashboard/StatsCards';
import TradeHistory from '@/components/trading/TradeHistory';
import PerformanceChart from '@/components/dashboard/PerformanceChart';
import TopAssetsWidget from '@/components/dashboard/TopAssetsWidget';
import KYCPopup from '@/components/dashboard/KYCPopup';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';
import AccountLevelsDialog from '@/components/dashboard/AccountLevelsDialog';
import { Button } from '@/components/ui/button';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import {
  TrendingUp,
  ArrowRight,
  DollarSign,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeft,
  History,
  Zap,
  ChevronRight,
  Trophy,
  Star,
  CheckCircle2,
  Wallet,
  Share2,
  ArrowLeftRight,
  HeadphonesIcon,
  Settings,
  MoreHorizontal,
  Swords,
  Signal,
  BarChart3,
  UsersRound,
  Clock,
  Shuffle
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
        <main className="p-3 lg:p-6 space-y-4 lg:space-y-6 max-w-[1400px] mx-auto">
          
          {/* Welcome Banner */}
          {showWelcome && (
            <div className={`lg:hidden transition-all duration-400 ease-out ${welcomeFading ? 'opacity-0 -translate-y-2 scale-95 max-h-0' : 'opacity-100 translate-y-0 scale-100 max-h-20 animate-in slide-in-from-top-2 fade-in duration-500'}`}>
              <div className="relative overflow-hidden rounded-2xl border border-emerald-500/15 bg-gradient-to-r from-emerald-500/8 to-emerald-500/3 px-3.5 py-2.5">
                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/12 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-foreground truncate">Welcome back, {displayName}!</p>
                      <p className="text-[10px] text-muted-foreground">You're logged in successfully</p>
                    </div>
                  </div>
                  <button onClick={dismissWelcome} className="p-1.5 rounded-lg hover:bg-muted/50 text-muted-foreground shrink-0 min-w-[28px] min-h-[28px] flex items-center justify-center">
                    <span className="text-xs">✕</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Header Section */}
          <div className="space-y-3 lg:space-y-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h1 className="text-lg lg:text-2xl font-extrabold text-foreground tracking-tight leading-tight">
                  {greeting}, <span className="bg-gradient-to-r from-primary to-cyan-400 bg-clip-text text-transparent">{displayName}</span>
                </h1>
                <div className="flex items-center gap-2 flex-wrap mt-0.5">
                  <p className="text-[11px] lg:text-sm text-muted-foreground/70">Here's your trading overview</p>
                  {currentLevel && (
                    <button
                      onClick={() => setAccountLevelsOpen(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-all active:scale-95 text-[10px] font-bold backdrop-blur-sm"
                      style={{
                        borderColor: currentLevel.color + '30',
                        background: currentLevel.color + '08',
                        color: currentLevel.color
                      }}
                    >
                      <Star className="w-3 h-3" />
                      {currentLevel.name}
                      {currentLevel.bonus_percentage > 0 && ` +${currentLevel.bonus_percentage}%`}
                    </button>
                  )}
                </div>
              </div>

              {/* Bell + Copy Trade - Mobile */}
              <div className="lg:hidden flex items-center gap-2 shrink-0">
                <NotificationPanel />
                <Link to="/copy-trading">
                  <div className="relative overflow-hidden rounded-xl px-3 py-2 border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-orange-500/5 active:scale-95 transition-all">
                    <div className="absolute top-0 right-0 flex items-center gap-0.5 px-1 py-[2px] rounded-bl-md bg-emerald-500 z-20">
                      <Zap className="w-2 h-2 text-white" />
                      <span className="text-[6px] font-extrabold text-white uppercase tracking-wide">Hot</span>
                    </div>
                    <div className="relative flex items-center gap-1.5">
                      <UsersRound className="w-4 h-4 text-amber-400" />
                      <span className="text-[10px] font-bold text-amber-300">Copy</span>
                    </div>
                  </div>
                </Link>
              </div>

              {/* Desktop buttons */}
              <div className="hidden lg:flex items-center gap-3">
                <BalanceSwitcher />
                <Link to="/copy-trading">
                  <Button variant="outline" className="border-amber-500/20 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 rounded-xl">
                    <Shuffle className="w-4 h-4 mr-2" />
                    Copy Trade
                  </Button>
                </Link>
                <Link to="/trading">
                  <Button className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg shadow-primary/20 rounded-xl transition-all">
                    <Zap className="w-4 h-4 mr-2" />
                    Start Trading
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <StatsCards />

          {/* Primary CTA - Mobile: Start Trading */}
          <Link to="/trading" className="lg:hidden block">
            <div className="relative overflow-hidden rounded-2xl p-3.5 bg-gradient-to-r from-primary to-primary/70 transition-all active:scale-[0.98] shadow-lg shadow-primary/20">
              <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_40%,rgba(255,255,255,0.06)_100%)]" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                    <Zap className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-primary-foreground font-bold text-[15px] tracking-tight">Start Trading</p>
                    <p className="text-primary-foreground/40 text-[11px]">Open trading terminal</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-primary-foreground/60" />
              </div>
            </div>
          </Link>

          {/* Quick Actions Grid */}
          <QuickActionsGrid />

          {/* Top Assets */}
          <TopAssetsWidget />

          {/* Two Column Layout for Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-5">
            <PerformanceChart />
            <DashboardLeaderboardWidget />
          </div>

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

const allActions = [
  { to: '/wallet', icon: Wallet, label: 'Wallet', iconColor: 'text-blue-400', hasAccent: true },
  { to: '/wallet?tab=deposit', icon: DollarSign, label: 'Deposit', iconColor: 'text-emerald-400', hasAccent: true },
  { to: '/wallet?tab=withdraw', icon: ArrowDownToLine, label: 'Withdraw', iconColor: 'text-orange-400', hasAccent: true },
  { to: '/transactions?type=deposit', icon: Clock, label: 'Deposit History', iconColor: 'text-muted-foreground', hasAccent: false },
  { to: '/transactions?type=withdrawal', icon: ArrowUpFromLine, label: 'Withdraw History', iconColor: 'text-muted-foreground', hasAccent: false },
  { to: '/trades', icon: History, label: 'Trade History', iconColor: 'text-muted-foreground', hasAccent: false },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transaction', iconColor: 'text-cyan-400', hasAccent: true },
  { to: '/referral', icon: Share2, label: 'Referral', iconColor: 'text-amber-400', hasAccent: true },
  { to: '/settings', icon: Settings, label: 'Settings', iconColor: 'text-muted-foreground', hasAccent: false },
  { to: '/copy-trading', icon: UsersRound, label: 'Copy Trade', iconColor: 'text-amber-400', hasAccent: true },
  { to: '/support', icon: HeadphonesIcon, label: 'Support', iconColor: 'text-muted-foreground', hasAccent: false },
  { to: '/tournaments', icon: Swords, label: 'Tournaments', iconColor: 'text-purple-400', hasAccent: true },
  { to: '/signals', icon: Signal, label: 'Signals', iconColor: 'text-cyan-400', hasAccent: true },
  { to: '/analytics', icon: BarChart3, label: 'Analytics', iconColor: 'text-muted-foreground', hasAccent: false },
];

const QuickActionsGrid: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isSwiping = useRef(false);

  const itemsPerPage = 8;
  const totalPages = Math.ceil(allActions.length / itemsPerPage);
  const needsPagination = allActions.length > itemsPerPage;

  const getPageItems = (page: number) => {
    if (page === 0 && needsPagination) {
      return allActions.slice(0, itemsPerPage - 1);
    }
    const start = page === 0 ? 0 : itemsPerPage - 1 + (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return allActions.slice(start, end);
  };

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(0, Math.min(page, totalPages - 1)));
  }, [totalPages]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isSwiping.current = false;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      isSwiping.current = true;
    }
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isSwiping.current) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const threshold = 50;
    if (dx < -threshold) {
      goToPage(currentPage + 1);
    } else if (dx > threshold) {
      goToPage(currentPage - 1);
    }
  }, [currentPage, goToPage]);

  const pageItems = getPageItems(currentPage);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-border/10 bg-card/40 backdrop-blur-sm px-2 py-4 lg:p-5 touch-pan-y"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Subtle top border shine */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
      
      <div className="grid grid-cols-4 gap-y-5 lg:gap-y-4 lg:gap-x-3 transition-opacity duration-200">
        {pageItems.map((action) => (
          <Link
            key={action.label}
            to={action.to}
            className="flex flex-col items-center gap-2 active:scale-[0.93] transition-all duration-150 no-underline group"
          >
            <div className="relative w-[46px] h-[46px] lg:w-14 lg:h-14 rounded-2xl bg-background/60 border border-border/10 flex items-center justify-center transition-all group-hover:bg-muted/30 group-hover:border-primary/15 group-hover:shadow-lg group-hover:shadow-primary/5">
              <action.icon className={`w-[20px] h-[20px] lg:w-5 lg:h-5 ${action.iconColor} transition-transform group-hover:scale-110`} strokeWidth={1.8} />
              {action.hasAccent && (
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-primary shadow-sm shadow-primary/30" />
              )}
            </div>
            <p className="font-medium text-[10px] lg:text-xs text-muted-foreground text-center leading-tight max-w-[64px] group-hover:text-foreground transition-colors">{action.label}</p>
          </Link>
        ))}

        {currentPage === 0 && needsPagination && (
          <button
            onClick={() => setCurrentPage(1)}
            className="flex flex-col items-center gap-2 active:scale-[0.93] transition-all duration-150 group"
          >
            <div className="w-[46px] h-[46px] lg:w-14 lg:h-14 rounded-2xl bg-background/60 border border-border/10 flex items-center justify-center group-hover:bg-primary/5 group-hover:border-primary/20 transition-all">
              <MoreHorizontal className="w-[20px] h-[20px] lg:w-5 lg:h-5 text-primary" strokeWidth={1.8} />
            </div>
            <p className="font-medium text-[10px] lg:text-xs text-muted-foreground text-center leading-tight group-hover:text-foreground transition-colors">More</p>
          </button>
        )}

        {currentPage > 0 && (
          <button
            onClick={() => setCurrentPage(0)}
            className="flex flex-col items-center gap-2 active:scale-[0.93] transition-all duration-150 group"
          >
            <div className="w-[46px] h-[46px] lg:w-14 lg:h-14 rounded-2xl bg-background/60 border border-border/10 flex items-center justify-center group-hover:bg-primary/5 group-hover:border-primary/20 transition-all">
              <ArrowLeft className="w-[20px] h-[20px] lg:w-5 lg:h-5 text-primary" strokeWidth={1.8} />
            </div>
            <p className="font-medium text-[10px] lg:text-xs text-muted-foreground text-center leading-tight group-hover:text-foreground transition-colors">Back</p>
          </button>
        )}
      </div>

      {needsPagination && (
        <div className="flex items-center justify-center gap-1.5 mt-4">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentPage(i)}
              className={`rounded-full transition-all duration-300 ${
                i === currentPage
                  ? 'w-5 h-1.5 bg-primary shadow-sm shadow-primary/30'
                  : 'w-1.5 h-1.5 bg-muted-foreground/20 hover:bg-muted-foreground/40'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const rankConfig = [
  { bg: 'bg-yellow-500/12', text: 'text-yellow-400', border: 'border-yellow-500/20', glow: 'shadow-yellow-500/10', label: '1' },
  { bg: 'bg-gray-400/12', text: 'text-gray-300', border: 'border-gray-400/20', glow: 'shadow-gray-400/10', label: '2' },
  { bg: 'bg-amber-600/12', text: 'text-amber-500', border: 'border-amber-600/20', glow: 'shadow-amber-500/10', label: '3' },
  { bg: 'bg-muted/30', text: 'text-muted-foreground', border: 'border-border/20', glow: '', label: '4' },
  { bg: 'bg-muted/30', text: 'text-muted-foreground', border: 'border-border/20', glow: '', label: '5' },
];

const DashboardLeaderboardWidget: React.FC = () => {
  const { data: entries } = useLeaderboard('daily');
  const top5 = (entries || []).slice(0, 5);

  if (top5.length === 0) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/10 bg-card/40 backdrop-blur-sm p-4 lg:p-6">
      {/* Top shine */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
      
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-yellow-500/10 border border-yellow-500/15 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-yellow-400" />
          </div>
          <div>
            <h3 className="text-sm lg:text-base font-semibold text-foreground">Top Traders</h3>
            <p className="text-[10px] text-muted-foreground/50">Daily leaderboard</p>
          </div>
        </div>
        <Link to="/top" className="text-[11px] text-primary font-medium flex items-center gap-0.5 no-underline hover:underline">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
      
      <div className="space-y-1">
        {top5.map((entry, i) => {
          const rc = rankConfig[i] || rankConfig[4];
          return (
            <div key={entry.id} className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-muted/10 transition-all duration-200 group">
              <div className={`w-6 h-6 rounded-full ${rc.bg} border ${rc.border} flex items-center justify-center shrink-0 ${rc.glow ? `shadow-sm ${rc.glow}` : ''}`}>
                <span className={`text-[10px] font-bold ${rc.text}`}>{rc.label}</span>
              </div>
              <div className="relative shrink-0">
                {entry.avatar_url ? (
                  <img src={entry.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover ring-1 ring-border/20" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-primary/8 flex items-center justify-center ring-1 ring-primary/15">
                    <span className="text-[10px] font-bold text-primary">{entry.avatar_initials}</span>
                  </div>
                )}
                {entry.country_code && (
                  <img src={`https://flagcdn.com/16x12/${entry.country_code.toLowerCase()}.png`} alt="" className="absolute -bottom-0.5 -right-0.5 w-3.5 h-2.5 rounded-[2px] border border-background" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">{entry.username}</p>
                <p className="text-[10px] text-muted-foreground/50">{entry.win_rate.toFixed(0)}% · {entry.trades_count} trades</p>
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
