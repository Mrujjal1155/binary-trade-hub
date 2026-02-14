import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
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
  Star
} from 'lucide-react';

const Dashboard: React.FC = () => {
  const { isAuthenticated, isAdmin, profile, wallet, isLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accountLevelsOpen, setAccountLevelsOpen] = useState(false);
  const { currentLevel } = useCurrentAccountLevel();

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
      <KYCPopup />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6 max-w-[1400px] mx-auto">
          {/* Welcome Section */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-foreground">
                {greeting}, <span className="text-gradient-blue">{displayName}</span> 👋
              </h1>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                <p className="text-sm text-muted-foreground">Here's your trading overview for today</p>
                {currentLevel && (
                  <button
                    onClick={() => setAccountLevelsOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-all active:scale-95 no-underline text-[10px] font-bold"
                    style={{ 
                      borderColor: currentLevel.color + '60',
                      background: currentLevel.color + '15',
                      color: currentLevel.color 
                    }}
                  >
                    <Star className="w-3 h-3" />
                    {currentLevel.name}
                    {currentLevel.bonus_percentage > 0 && ` +${currentLevel.bonus_percentage}%`}
                  </button>
                )}
                <Link to="/copy-trading" className="relative inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/40 transition-all active:scale-95 no-underline group overflow-hidden shadow-[0_0_8px_rgba(245,158,11,0.2)]" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(234,88,12,0.18))' }}>
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent animate-shimmer" />
                  <span className="relative z-10 text-[10px] font-extrabold text-red-400 animate-pulse">🔥</span>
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
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary to-primary/70 p-4 shadow-lg shadow-primary/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-bold text-base">Start Trading</p>
                    <p className="text-white/70 text-xs">Open trading terminal</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-white/80" />
              </div>
            </div>
          </Link>

          {/* Quick Actions Grid */}
          <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-4 lg:p-6">
            <h3 className="text-base lg:text-lg font-semibold mb-4 text-foreground">Quick Actions</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { to: '/trading', icon: TrendingUp, label: 'Trade Now', sub: 'Open terminal', gradient: 'from-blue-500/15 to-cyan-500/15', iconColor: 'text-blue-400', hoverBorder: 'hover:border-blue-500/30' },
                { to: '/wallet', icon: DollarSign, label: 'Deposit', sub: 'Add funds', gradient: 'from-emerald-500/15 to-green-500/15', iconColor: 'text-emerald-400', hoverBorder: 'hover:border-emerald-500/30' },
                { to: '/wallet', icon: ArrowDownToLine, label: 'Withdraw', sub: 'Cash out', gradient: 'from-amber-500/15 to-orange-500/15', iconColor: 'text-amber-400', hoverBorder: 'hover:border-amber-500/30' },
                { to: '/history', icon: History, label: 'History', sub: 'View trades', gradient: 'from-violet-500/15 to-purple-500/15', iconColor: 'text-violet-400', hoverBorder: 'hover:border-violet-500/30' },
              ].map((action) => (
                <Link 
                  key={action.label}
                  to={action.to} 
                  className={`relative overflow-hidden p-4 rounded-xl border border-border/50 ${action.hoverBorder} active:scale-[0.97] transition-all duration-200 text-center group no-underline`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${action.gradient} opacity-60 group-hover:opacity-100 transition-opacity`} />
                  <div className="relative">
                    <action.icon className={`w-6 h-6 lg:w-7 lg:h-7 ${action.iconColor} mx-auto mb-2 group-hover:scale-110 transition-transform`} />
                    <p className="font-semibold text-sm text-foreground">{action.label}</p>
                    <p className="text-[10px] lg:text-xs text-muted-foreground mt-0.5">{action.sub}</p>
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

const DashboardLeaderboardWidget: React.FC = () => {
  const { data: entries } = useLeaderboard('daily');
  const top5 = (entries || []).slice(0, 5);
  const rankEmojis = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

  if (top5.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-4 lg:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h3 className="text-base lg:text-lg font-semibold text-foreground">Top Traders</h3>
        </div>
        <Link to="/top" className="text-xs text-primary font-medium flex items-center gap-1 no-underline hover:underline">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="space-y-3">
        {top5.map((entry, i) => (
          <div key={entry.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
            <span className="text-base w-6 text-center">{rankEmojis[i]}</span>
            <div className="relative flex-shrink-0">
              {entry.avatar_url ? (
                <img src={entry.avatar_url} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{entry.avatar_initials}</span>
                </div>
              )}
              {entry.country_code && (
                <img src={`https://flagcdn.com/16x12/${entry.country_code.toLowerCase()}.png`} alt="" className="absolute -bottom-0.5 -right-0.5 w-4 h-3 rounded-[2px] border border-background" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{entry.username}</p>
              <p className="text-[11px] text-muted-foreground">Win Rate: {entry.win_rate.toFixed(0)}% · {entry.trades_count} trades</p>
            </div>
            <span className={`text-sm font-bold font-mono ${entry.profit >= 0 ? 'text-emerald-400' : 'text-destructive'}`}>
              {entry.profit >= 0 ? '+' : '-'}${Math.abs(entry.profit).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
