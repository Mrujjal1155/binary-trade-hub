import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate } from 'react-router-dom';
import { Trophy, Lock, Info, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLeaderboardSettings } from '@/hooks/useFeatureToggles';
import { useMyLeaderboardPosition } from '@/hooks/useMyLeaderboardPosition';
import { useLeaderboard, LeaderboardEntry } from '@/hooks/useLeaderboard';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { Skeleton } from '@/components/ui/skeleton';

const Top: React.FC = () => {
  const { isAuthenticated, isLoading, profile } = useAuth();
  const { data: leaderboardSettings } = useLeaderboardSettings();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const selectedPeriod = 'daily';

  const { data: leaderboard = [], isLoading: leaderboardLoading } = useLeaderboard(selectedPeriod);
  const { data: myPosition } = useMyLeaderboardPosition(selectedPeriod);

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
    return colors[name.charCodeAt(0) % colors.length];
  };

  const pageContent = (
    <div className="space-y-0">
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground">Leader Board</h2>
        <p className="text-xs text-muted-foreground">of the Day</p>
      </div>

      {/* Your Position */}
      <div className="rounded-xl border border-border bg-card/80 p-3 mb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/40 to-primary/10 flex items-center justify-center overflow-hidden">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="You" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-primary">
                  {profile?.full_name?.charAt(0) || '?'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {profile?.country_code && (
                <img
                  src={`https://flagcdn.com/w40/${profile.country_code.toLowerCase()}.png`}
                  alt={profile.country_code}
                  className="w-4 h-4 rounded-full object-cover"
                />
              )}
              <span className="text-sm font-medium text-foreground">
                {(profile as any)?.nickname || profile?.full_name || 'You'}
              </span>
            </div>
          </div>
          <span className={`text-sm font-bold font-mono ${(myPosition?.profit ?? 0) >= 0 ? 'text-success' : 'text-destructive'}`}>
            {(myPosition?.profit ?? 0) >= 0 ? '+' : '-'}${Math.abs(myPosition?.profit ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-muted-foreground">
            Position: <span className="font-semibold text-foreground">{myPosition?.position ? `#${myPosition.position}` : 'Not Ranked'}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {myPosition?.regularTrades ?? 0} trades • {myPosition?.copyTrades ?? 0} copy • {myPosition?.winRate ?? 0}% win
          </p>
        </div>
      </div>

      {/* How does this rating work? */}
      <button
        onClick={() => setShowHowItWorks(true)}
        className="flex items-center gap-2 mb-4 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/15 transition-all w-full"
      >
        <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center">
          <Trophy className="w-4 h-4 text-amber-400" />
        </div>
        <span className="text-sm font-medium text-amber-400">How does this rating work?</span>
      </button>

      {leaderboardLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : leaderboard.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-semibold text-foreground/70">No traders yet</p>
          <p className="text-sm mt-1">Start trading to appear on the leaderboard!</p>
        </div>
      ) : (
        <div className="space-y-0">
          {leaderboard.map((user, index) => (
            <LeaderboardRow key={user.id} entry={user} rank={index + 1} getAvatarColor={getAvatarColor} />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Leaderboard" description="See top traders ranked by profit, win rate and trade count." path="/top" breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Leaderboard', path: '/top' }]} />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <div className="lg:hidden pb-20 pt-16">
        <div className="px-4 py-2">
          {pageContent}
        </div>
      </div>

      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="max-w-2xl mx-auto">
            {pageContent}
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

      {/* How it works modal */}
      {showHowItWorks && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowHowItWorks(false)}>
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-5 animate-scale-in shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Top</p>
                  <h3 className="text-lg font-bold text-foreground">How does it work?</h3>
                </div>
              </div>
              <button onClick={() => setShowHowItWorks(false)} className="p-1.5 rounded-full hover:bg-secondary/50 transition-colors">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="rounded-xl border border-border/50 p-4 mb-4 bg-secondary/20">
              <p className="text-sm text-muted-foreground mb-4">
                All traders on our platform participate in this rating. Main features of the rating:
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <span className="text-sm text-foreground">Calculated every day, from 00:00 UTC to 23:59 UTC</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <span className="text-sm text-foreground">Participants can only be those who trade in live mode</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <span className="text-sm text-foreground">Your position depends on the amount of earned money</span>
                </li>
              </ul>
            </div>

            {/* My rating preview */}
            <div>
              <h4 className="text-sm font-bold text-foreground mb-2">My rating in the Leader Board</h4>
              <div className="rounded-xl border border-border/50 bg-secondary/20 p-3">
                <div className="w-full h-1.5 rounded-full bg-muted/30 mb-3">
                  <div className="h-full rounded-full bg-primary/50" style={{ width: '2%' }} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {profile?.country_code && (
                      <img
                        src={`https://flagcdn.com/w40/${profile.country_code.toLowerCase()}.png`}
                        alt={profile.country_code}
                        className="w-4 h-4 rounded-full object-cover"
                      />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      {(profile as any)?.nickname || profile?.full_name || 'You'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Your position: <span className="font-semibold text-foreground">{myPosition?.position ? `#${myPosition.position}` : '-'}</span></span>
                    <span>•</span>
                    <span className={`font-bold ${(myPosition?.profit ?? 0) >= 0 ? 'text-success' : 'text-destructive'}`}>
                      ${Math.abs(myPosition?.profit ?? 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Unified list row for all ranks
const LeaderboardRow = ({ entry, rank, getAvatarColor }: { entry: LeaderboardEntry; rank: number; getAvatarColor: (n: string) => string }) => {
  const isTop3 = rank <= 3;
  const rankBgColor = rank === 1 ? 'bg-yellow-500 text-black' : rank === 2 ? 'bg-gray-400 text-black' : rank === 3 ? 'bg-amber-700 text-white' : 'bg-muted text-muted-foreground';
  const ringClass = isTop3
    ? rank === 1 ? 'ring-2 ring-yellow-400' : rank === 2 ? 'ring-2 ring-gray-400' : 'ring-2 ring-amber-600'
    : '';

  return (
    <div className="flex items-center justify-between py-3 px-2 border-b border-border/20 last:border-b-0 animate-fade-in" style={{ animationDelay: `${Math.min(rank, 25) * 40}ms` }}>
      <div className="flex items-center gap-3">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${rankBgColor}`}>
          {rank}
        </div>
        <div className="relative">
          <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${getAvatarColor(entry.username)} flex items-center justify-center shadow-md overflow-hidden ${ringClass}`}>
            {entry.avatar_url ? (
              <img src={entry.avatar_url} alt={entry.username} className="w-full h-full object-cover" />
            ) : (
              <span className="font-bold text-white text-sm">{entry.avatar_initials || entry.username.charAt(0)}</span>
            )}
          </div>
          {isTop3 && (
            <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border border-background ${rankBgColor}`}>
              {rank}
            </div>
          )}
          {entry.country_code && (
            <img
              src={`https://flagcdn.com/w40/${entry.country_code.toLowerCase()}.png`}
              alt={entry.country_code}
              className={`absolute ${isTop3 ? '-bottom-1 -left-1' : '-bottom-0.5 -right-0.5'} w-4 h-4 rounded-full border border-background object-cover`}
            />
          )}
        </div>
        <span className="font-semibold text-foreground text-sm truncate max-w-[120px] lg:max-w-[200px]">
          {entry.username}
        </span>
      </div>
      <div className="text-right">
        <span className={`font-mono font-bold text-sm ${entry.profit >= 0 ? 'text-success' : 'text-destructive'}`}>
          {entry.profit >= 0 ? '+' : '-'}${Math.abs(entry.profit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <p className="text-[10px] text-muted-foreground">
          {entry.regular_trades ?? entry.trades_count} trades • {entry.copy_trades ?? 0} copy • {entry.win_rate}% win
        </p>
      </div>
    </div>
  );
};

export default Top;
