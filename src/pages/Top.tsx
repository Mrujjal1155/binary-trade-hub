import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Crown, Trophy, Medal, Lock } from 'lucide-react';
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
  const [selectedPeriod, setSelectedPeriod] = useState('daily');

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

  const periods = [
    { key: 'daily', label: 'Day' },
    { key: 'weekly', label: 'Week' },
    { key: 'monthly', label: 'Month' },
    { key: 'all_time', label: 'All' },
  ];

  const subtitleMap: Record<string, string> = {
    daily: 'of the Day',
    weekly: 'of the Week',
    monthly: 'of the Month',
    all_time: 'All Time',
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
    return colors[name.charCodeAt(0) % colors.length];
  };

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  // Reorder for podium: 2nd, 1st, 3rd
  const podiumOrder = top3.length >= 3
    ? [top3[1], top3[0], top3[2]]
    : top3;

  const PodiumCard = ({ entry, rank, isCenter }: { entry: LeaderboardEntry; rank: number; isCenter: boolean }) => {
    const heights = { 1: 'h-24', 2: 'h-16', 3: 'h-12' };
    const avatarSize = isCenter ? 'w-18 h-18' : 'w-13 h-13';
    const crownSize = isCenter ? 'w-8 h-8' : 'w-5 h-5';
    const ringColor = rank === 1 ? 'ring-yellow-400' : rank === 2 ? 'ring-gray-400' : 'ring-amber-600';

    const glowAnim = rank === 1
      ? 'animate-[glow-gold_2s_ease-in-out_infinite]'
      : rank === 2
      ? 'animate-[glow-silver_3s_ease-in-out_infinite]'
      : 'animate-[glow-bronze_3s_ease-in-out_infinite]';

    return (
      <div
        className={`flex flex-col items-center ${isCenter ? '-mt-6' : 'mt-4'}`}
        style={{
          animation: `podium-rise 0.6s ease-out ${rank * 150}ms both, fade-in 0.4s ease-out ${rank * 150}ms both`,
        }}
      >
        {/* Crown / Medal with animation */}
        <div className="relative mb-1">
          {rank === 1 && (
            <div className="animate-[crown-float_2s_ease-in-out_infinite]">
              <Crown className={`${crownSize} text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]`} />
            </div>
          )}
          {rank === 2 && (
            <div className="animate-[crown-float_2.5s_ease-in-out_infinite_0.3s]">
              <Trophy className={`${crownSize} text-gray-400 drop-shadow-[0_0_6px_rgba(156,163,175,0.4)]`} />
            </div>
          )}
          {rank === 3 && (
            <div className="animate-[crown-float_2.5s_ease-in-out_infinite_0.6s]">
              <Medal className={`${crownSize} text-amber-600 drop-shadow-[0_0_6px_rgba(180,83,9,0.4)]`} />
            </div>
          )}
        </div>

        {/* Avatar with glow */}
        <div className="relative">
          <div className={`${avatarSize} rounded-full bg-gradient-to-br ${getAvatarColor(entry.username)} flex items-center justify-center ring-2 ${ringColor} ${glowAnim} overflow-hidden`}>
            {entry.avatar_url ? (
              <img src={entry.avatar_url} alt={entry.username} className="w-full h-full object-cover" />
            ) : (
              <span className={`font-bold text-white ${isCenter ? 'text-xl' : 'text-sm'}`}>
                {entry.avatar_initials || entry.username.charAt(0)}
              </span>
            )}
          </div>
          {/* Shimmer ring */}
          <div className={`absolute inset-0 rounded-full border-2 ${
            rank === 1 ? 'border-yellow-400/30' : rank === 2 ? 'border-gray-400/20' : 'border-amber-600/20'
          } animate-[shimmer-ring_2s_linear_infinite]`} />
          {/* Country flag */}
          {entry.country_code && (
            <img
              src={`https://flagcdn.com/w40/${entry.country_code.toLowerCase()}.png`}
              alt={entry.country_code}
              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-background object-cover"
            />
          )}
          {/* Rank badge */}
          <div className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
            rank === 1 ? 'bg-yellow-500 text-black' : rank === 2 ? 'bg-gray-400 text-black' : 'bg-amber-700 text-white'
          }`}>
            {rank}
          </div>
        </div>

        {/* Name */}
        <p className={`font-semibold text-foreground mt-2.5 truncate max-w-[80px] text-center ${isCenter ? 'text-sm' : 'text-xs'}`}>
          {entry.username}
        </p>

        {/* Profit with pulse for #1 */}
        <p className={`font-mono font-bold ${entry.profit >= 0 ? 'text-success' : 'text-destructive'} ${isCenter ? 'text-sm' : 'text-xs'} ${rank === 1 ? 'animate-[profit-pulse_2s_ease-in-out_infinite]' : ''}`}>
          {entry.profit >= 0 ? '+' : '-'}${Math.abs(entry.profit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>

        {/* Podium bar with shine */}
        <div className={`w-20 ${heights[rank as 1|2|3] || 'h-12'} rounded-t-lg mt-2 relative overflow-hidden ${
          rank === 1
            ? 'bg-gradient-to-t from-yellow-600/40 to-yellow-400/20 border border-yellow-500/30'
            : rank === 2
            ? 'bg-gradient-to-t from-gray-500/30 to-gray-400/10 border border-gray-400/20'
            : 'bg-gradient-to-t from-amber-700/30 to-amber-600/10 border border-amber-600/20'
        }`}
          style={{ animation: `podium-grow 0.8s ease-out ${rank * 150 + 200}ms both` }}
        >
          {/* Shine sweep */}
          <div className="absolute inset-0 animate-[shine-sweep_3s_ease-in-out_infinite]"
            style={{
              background: `linear-gradient(105deg, transparent 40%, ${
                rank === 1 ? 'rgba(250,204,21,0.15)' : rank === 2 ? 'rgba(156,163,175,0.1)' : 'rgba(180,83,9,0.1)'
              } 50%, transparent 60%)`,
            }}
          />
        </div>
      </div>
    );
  };

  const PageContent = () => (
    <div className="space-y-0">
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-foreground">Leader Board</h2>
        <p className="text-xs text-muted-foreground">{subtitleMap[selectedPeriod]}</p>
        <div className="flex items-center justify-center gap-1 mt-2">
          {periods.map((p) => (
            <button
              key={p.key}
              onClick={() => setSelectedPeriod(p.key)}
              className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                selectedPeriod === p.key
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Your Position */}
      <div className="rounded-xl border border-border bg-card/80 p-3 mb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* User avatar */}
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
            ${(myPosition?.profit ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        {myPosition && myPosition.trades > 0 ? (
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-muted-foreground">
              Position: <span className="font-semibold text-foreground">{myPosition.position ? `#${myPosition.position}` : '-'}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {myPosition.regularTrades ?? 0} trades • {myPosition.copyTrades ?? 0} copy • {myPosition.winRate ?? 0}% win
            </p>
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground mt-1.5 text-center">
            Start trading to appear on the leaderboard 🚀
          </p>
        )}
      </div>

      {leaderboardLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          {Array.from({ length: 5 }).map((_, i) => (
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
        <>
          {/* Top 3 Podium */}
          {top3.length >= 3 && (
            <div className="flex items-end justify-center gap-2 mb-6 px-2">
              {podiumOrder.map((entry, i) => {
                const rank = i === 0 ? 2 : i === 1 ? 1 : 3;
                return (
                  <PodiumCard
                    key={entry.id}
                    entry={entry}
                    rank={rank}
                    isCenter={rank === 1}
                  />
                );
              })}
            </div>
          )}

          {/* If less than 3, show them in list */}
          {top3.length < 3 && top3.length > 0 && (
            <div className="space-y-0 mb-4">
              {top3.map((user, index) => (
                <LeaderboardRow key={user.id} entry={user} rank={index + 1} getAvatarColor={getAvatarColor} />
              ))}
            </div>
          )}

          {/* Remaining list */}
          {rest.length > 0 && (
            <div className="space-y-0">
              {rest.map((user, index) => (
                <LeaderboardRow key={user.id} entry={user} rank={index + 4} getAvatarColor={getAvatarColor} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <div className="lg:hidden pb-20 pt-16">
        <div className="px-4 py-2">
          <PageContent />
        </div>
      </div>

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

// List row for rank 4+
const LeaderboardRow = ({ entry, rank, getAvatarColor }: { entry: LeaderboardEntry; rank: number; getAvatarColor: (n: string) => string }) => {
  const isTop3 = rank <= 3;
  const rankBgColor = rank === 1 ? 'bg-yellow-500 text-black' : rank === 2 ? 'bg-gray-400 text-black' : rank === 3 ? 'bg-amber-700 text-white' : 'bg-muted text-muted-foreground';

  return (
    <div className="flex items-center justify-between py-3 px-2 border-b border-border/20 last:border-b-0 animate-fade-in" style={{ animationDelay: `${rank * 40}ms` }}>
      <div className="flex items-center gap-3">
        {/* Rank badge */}
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${rankBgColor}`}>
          {rank}
        </div>
        {/* Avatar with country flag */}
        <div className="relative">
          <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${getAvatarColor(entry.username)} flex items-center justify-center shadow-md overflow-hidden`}>
            {entry.avatar_url ? (
              <img src={entry.avatar_url} alt={entry.username} className="w-full h-full object-cover" />
            ) : (
              <span className="font-bold text-white text-sm">{entry.avatar_initials || entry.username.charAt(0)}</span>
            )}
          </div>
          {entry.country_code && (
            <img
              src={`https://flagcdn.com/w40/${entry.country_code.toLowerCase()}.png`}
              alt={entry.country_code}
              className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border border-background object-cover"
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
