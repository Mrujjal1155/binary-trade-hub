import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Crown, Trophy, Medal, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboardSettings } from '@/hooks/useFeatureToggles';
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { Badge } from '@/components/ui/badge';

// Mock leaderboard data
const mockLeaderboard = [
  { rank: 1, username: 'CryptoKing', profit: 15420.50, trades: 234, winRate: 68 },
  { rank: 2, username: 'TraderPro', profit: 12350.00, trades: 189, winRate: 65 },
  { rank: 3, username: 'BinaryMaster', profit: 9875.25, trades: 156, winRate: 62 },
  { rank: 4, username: 'WinStreak', profit: 8500.00, trades: 142, winRate: 59 },
  { rank: 5, username: 'ChartWizard', profit: 7200.75, trades: 128, winRate: 57 },
  { rank: 6, username: 'ProfitHunter', profit: 6100.00, trades: 115, winRate: 55 },
  { rank: 7, username: 'GoldTrader', profit: 5450.50, trades: 98, winRate: 54 },
  { rank: 8, username: 'MarketGuru', profit: 4800.00, trades: 87, winRate: 52 },
  { rank: 9, username: 'BullRunner', profit: 4200.25, trades: 76, winRate: 51 },
  { rank: 10, username: 'TrendMaster', profit: 3950.00, trades: 69, winRate: 50 },
];

const Top: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { data: leaderboardSettings } = useLeaderboardSettings();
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

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-5 h-5 text-yellow-400" />;
      case 2: return <Trophy className="w-5 h-5 text-gray-400" />;
      case 3: return <Medal className="w-5 h-5 text-amber-600" />;
      default: return <span className="text-sm font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankBg = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border-yellow-500/30';
      case 2: return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/30';
      case 3: return 'bg-gradient-to-r from-amber-600/20 to-orange-600/20 border-amber-600/30';
      default: return 'bg-card border-border/50';
    }
  };

  const PageContent = () => (
    <div className="space-y-4">
      {/* Period Selector */}
      <div className="flex gap-2">
        <button className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
          Weekly
        </button>
        <button className="flex-1 py-2 rounded-lg bg-secondary/50 text-muted-foreground text-sm font-medium">
          Monthly
        </button>
        <button className="flex-1 py-2 rounded-lg bg-secondary/50 text-muted-foreground text-sm font-medium">
          All Time
        </button>
      </div>

      {/* Leaderboard */}
      <div className="space-y-2">
        {mockLeaderboard.map((user) => (
          <div
            key={user.rank}
            className={`flex items-center justify-between p-4 rounded-xl border ${getRankBg(user.rank)}`}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center">
                {getRankIcon(user.rank)}
              </div>
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="font-bold text-primary">{user.username.charAt(0)}</span>
              </div>
              <div>
                <p className="font-semibold text-foreground">{user.username}</p>
                <p className="text-xs text-muted-foreground">{user.trades} trades • {user.winRate}% win</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono font-bold text-success">+${user.profit.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Profit</p>
            </div>
          </div>
        ))}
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
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Leaderboard</h1>
          </div>
          <Badge className="bg-warning/20 text-warning border-warning/30">
            <Crown className="w-3 h-3 mr-1" />
            PRO
          </Badge>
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
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Leaderboard</h1>
              <p className="text-muted-foreground">Top traders this week</p>
            </div>
            <Badge className="bg-warning/20 text-warning border-warning/30">
              <Crown className="w-3 h-3 mr-1" />
              PRO
            </Badge>
          </div>
          <div className="max-w-4xl">
            <PageContent />
          </div>
        </main>
      </div>

      {/* Locked Overlay for Non-PRO (if enabled) */}
      {leaderboardSettings?.is_pro_only && (
        <div className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center p-6">
            <Lock className="w-12 h-12 text-warning mx-auto mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">PRO Feature</h2>
            <p className="text-muted-foreground mb-4">Upgrade to PRO to access the leaderboard</p>
            <button className="px-6 py-3 rounded-xl bg-warning text-warning-foreground font-semibold">
              Upgrade to PRO
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Top;
