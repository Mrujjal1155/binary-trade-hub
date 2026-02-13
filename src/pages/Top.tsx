import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Crown, Trophy, Medal, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboardSettings } from '@/hooks/useFeatureToggles';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const Top: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { data: leaderboardSettings } = useLeaderboardSettings();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('daily');

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useLeaderboard(selectedPeriod);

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

  const periods = [
    { key: 'daily', label: 'Today' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'all_time', label: 'All Time' },
  ];

  const PageContent = () => (
    <div className="space-y-4">
      {/* Period Selector */}
      <div className="flex gap-2">
        {periods.map((p) => (
          <button
            key={p.key}
            onClick={() => setSelectedPeriod(p.key)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedPeriod === p.key
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary/50 text-muted-foreground'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Leaderboard */}
      <div className="space-y-2">
        {leaderboardLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Trophy className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No traders yet</p>
            <p className="text-sm">Start trading to appear on the leaderboard!</p>
          </div>
        ) : (
          leaderboard.map((user, index) => {
            const rank = index + 1;
            return (
              <div
                key={user.id}
                className={`flex items-center justify-between p-4 rounded-xl border ${getRankBg(rank)}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 flex items-center justify-center">
                    {getRankIcon(rank)}
                  </div>
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <span className="font-bold text-primary">{user.avatar_initials || user.username.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{user.username}</p>
                    <p className="text-xs text-muted-foreground">{user.trades_count} trades • {user.win_rate}% win</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-success">+${user.profit.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Profit</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20 pt-16">
        <div className="p-4">
          <PageContent />
        </div>
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Leaderboard</h1>
              <p className="text-muted-foreground">Top traders by profit</p>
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
