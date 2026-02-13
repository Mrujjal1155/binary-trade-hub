import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Crown, Trophy, Medal, Lock, X, ChevronLeft } from 'lucide-react';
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

  const periods = [
    { key: 'daily', label: 'of the Day' },
    { key: 'weekly', label: 'of the Week' },
    { key: 'monthly', label: 'of the Month' },
    { key: 'all_time', label: 'All Time' },
  ];

  const currentPeriodLabel = periods.find(p => p.key === selectedPeriod)?.label || '';

  const getRankBadge = (rank: number) => {
    const colors: Record<number, string> = {
      1: 'bg-yellow-500 text-black',
      2: 'bg-gray-400 text-black',
      3: 'bg-amber-700 text-white',
    };
    return (
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${colors[rank] || 'bg-muted text-muted-foreground'}`}>
        {rank}
      </div>
    );
  };

  const getAvatarColor = (name: string) => {
    const colors = [
      'from-blue-500 to-cyan-400',
      'from-purple-500 to-pink-400',
      'from-green-500 to-emerald-400',
      'from-orange-500 to-yellow-400',
      'from-red-500 to-rose-400',
      'from-indigo-500 to-blue-400',
      'from-teal-500 to-green-400',
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const PageContent = () => (
    <div className="space-y-0">
      {/* Header with period */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground">Leader Board</h2>
        <div className="flex items-center justify-center gap-2 mt-1">
          {periods.map((p) => (
            <button
              key={p.key}
              onClick={() => setSelectedPeriod(p.key)}
              className={`text-xs px-2 py-1 rounded-md transition-colors ${
                selectedPeriod === p.key
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.key === 'daily' ? 'Day' : p.key === 'weekly' ? 'Week' : p.key === 'monthly' ? 'Month' : 'All'}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-1">{currentPeriodLabel}</p>
      </div>

      {/* Your Position Card */}
      <div className="rounded-xl border border-border bg-card/80 p-3 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-sm font-mono text-muted-foreground">Your position</span>
          </div>
          <span className="text-sm font-bold text-success">$0.00</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Your position: -</p>
      </div>

      {/* Leaderboard List */}
      <div className="space-y-0">
        {leaderboardLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-none border-b border-border/30" />
          ))
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-semibold text-foreground/70">No traders yet</p>
            <p className="text-sm mt-1">Start trading to appear on the leaderboard!</p>
          </div>
        ) : (
          leaderboard.map((user, index) => {
            const rank = index + 1;
            return (
              <div
                key={user.id}
                className="flex items-center justify-between py-3 px-2 border-b border-border/20 last:border-b-0"
              >
                <div className="flex items-center gap-3">
                  {getRankBadge(rank)}
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${getAvatarColor(user.username)} flex items-center justify-center shadow-md`}>
                    <span className="font-bold text-white text-sm">{user.avatar_initials || user.username.charAt(0)}</span>
                  </div>
                  <span className="font-semibold text-foreground text-sm truncate max-w-[120px] lg:max-w-[200px]">
                    {user.username}
                  </span>
                </div>
                <span className="font-mono font-bold text-success text-sm">
                  ${user.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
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
        <div className="px-4 py-2">
          <PageContent />
        </div>
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="max-w-2xl mx-auto">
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
