import React, { useState, useEffect } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import PageSEO from '@/components/PageSEO';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  useTournament, 
  useTournamentParticipants, 
  useTournamentPrizes,
  useMyParticipation,
  useJoinTournament,
  useRebuyTournament 
} from '@/hooks/useTournaments';
import { useRealtimeLeaderboard, useRealtimeTournamentStatus } from '@/hooks/useRealtimeLeaderboard';
import TournamentWinnersPodium from '@/components/tournament/TournamentWinnersPodium';
import TournamentPrizeBreakdown from '@/components/tournament/TournamentPrizeBreakdown';
import TournamentMyResult from '@/components/tournament/TournamentMyResult';
import TournamentFinalLeaderboard from '@/components/tournament/TournamentFinalLeaderboard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Trophy, 
  Users, 
  Clock, 
  DollarSign, 
  ArrowLeft,
  Medal,
  TrendingUp,
  TrendingDown,
  Target,
  Timer,
  Loader2,
  Crown,
  Award,
  Wifi,
  WifiOff,
  PartyPopper,
  RefreshCw
} from 'lucide-react';
import { format, differenceInSeconds } from 'date-fns';

const TournamentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isLoading: authLoading, user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [countdown, setCountdown] = useState<string>('');
  
  const { data: tournament, isLoading: loadingTournament } = useTournament(id);
  const { data: participants, isLoading: loadingParticipants } = useTournamentParticipants(id);
  const { data: prizes } = useTournamentPrizes(id);
  const { data: myParticipation } = useMyParticipation(id);
  const joinMutation = useJoinTournament();
  const rebuyMutation = useRebuyTournament();
  // Real-time leaderboard updates
  const { isConnected, lastUpdate } = useRealtimeLeaderboard({ 
    tournamentId: id, 
    enabled: tournament?.status === 'active' 
  });
  
  // Real-time tournament status updates
  useRealtimeTournamentStatus(id);
  
  // Countdown timer
  useEffect(() => {
    if (!tournament) return;
    
    const updateCountdown = () => {
      const now = new Date();
      const start = new Date(tournament.start_time);
      const end = new Date(tournament.end_time);
      
      if (tournament.status === 'upcoming') {
        const diff = differenceInSeconds(start, now);
        if (diff <= 0) {
          setCountdown('Starting...');
          return;
        }
        const hours = Math.floor(diff / 3600);
        const minutes = Math.floor((diff % 3600) / 60);
        const seconds = diff % 60;
        setCountdown(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      } else if (tournament.status === 'active') {
        const diff = differenceInSeconds(end, now);
        if (diff <= 0) {
          setCountdown('Ending...');
          return;
        }
        const hours = Math.floor(diff / 3600);
        const minutes = Math.floor((diff % 3600) / 60);
        const seconds = diff % 60;
        setCountdown(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [tournament]);
  
  // Old realtime subscription removed - now using useRealtimeLeaderboard hook
  
  if (authLoading || loadingTournament) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  
  if (isAdmin) {
    return <Navigate to="/admin" />;
  }
  
  if (!tournament) {
    return <Navigate to="/tournaments" />;
  }
  
  const myRank = participants?.findIndex(p => p.user_id === user?.id) ?? -1;
  const hasJoined = !!myParticipation;
  
  const getRankIcon = (rank: number) => {
    if (rank === 0) return <Crown className="w-5 h-5 text-yellow-500" />;
    if (rank === 1) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 2) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold">{rank + 1}</span>;
  };
  
  const getPrizeForRank = (rank: number) => {
    const prize = prizes?.find(p => rank + 1 >= p.rank_from && rank + 1 <= p.rank_to);
    return prize?.prize_amount || 0;
  };
  
  return (
    <div className="min-h-screen bg-background">
      <PageSEO title={tournament?.name || 'Tournament'} noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6 pb-24 lg:pb-6">
          {/* Back Button */}
          <Button 
            variant="ghost" 
            onClick={() => navigate('/tournaments')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Tournaments
          </Button>
          
          {/* Tournament Header */}
          <div className="glass-card p-4 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center flex-shrink-0">
                  <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">{tournament.name}</h1>
                    {tournament.status === 'active' && (
                      <Badge className="bg-success/20 text-success border-success/30 animate-pulse text-xs">🔴 LIVE</Badge>
                    )}
                    {tournament.status === 'upcoming' && (
                      <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">Upcoming</Badge>
                    )}
                    {tournament.status === 'finished' && (
                      <Badge variant="secondary" className="text-xs">Finished</Badge>
                    )}
                  </div>
                  {tournament.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{tournament.description}</p>
                  )}
                </div>
              </div>
              
              {/* Countdown Timer */}
              {(tournament.status === 'active' || tournament.status === 'upcoming') && (
                <div className="flex flex-col items-center lg:items-end">
                  <span className="text-sm text-muted-foreground mb-1">
                    {tournament.status === 'upcoming' ? 'Starts in' : 'Ends in'}
                  </span>
                  <div className="text-3xl font-mono font-bold text-primary">
                    {countdown}
                  </div>
                </div>
              )}
            </div>
            
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-2 sm:gap-4 mt-4 sm:mt-6">
              <div className="p-3 sm:p-4 rounded-xl bg-success/10 border border-success/20">
                <div className="flex items-center gap-1.5 mb-1">
                  <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-success" />
                  <span className="text-xs sm:text-sm text-muted-foreground">Prize Pool</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-success">${tournament.prize_pool.toLocaleString()}</p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl bg-primary/10 border border-primary/20">
                <div className="flex items-center gap-1.5 mb-1">
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                  <span className="text-xs sm:text-sm text-muted-foreground">Participants</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-foreground">
                  {tournament.participant_count}
                  {tournament.max_participants && (
                    <span className="text-sm sm:text-lg text-muted-foreground">/{tournament.max_participants}</span>
                  )}
                </p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl bg-warning/10 border border-warning/20">
                <div className="flex items-center gap-1.5 mb-1">
                  <Timer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-warning" />
                  <span className="text-xs sm:text-sm text-muted-foreground">Entry Fee</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-foreground">
                  {tournament.is_free ? 'FREE' : `$${tournament.entry_fee}`}
                </p>
              </div>
              <div className="p-3 sm:p-4 rounded-xl bg-accent/10 border border-accent/20">
                <div className="flex items-center gap-1.5 mb-1">
                  <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent" />
                  <span className="text-xs sm:text-sm text-muted-foreground">Payout</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-foreground">{tournament.fixed_payout_percentage}%</p>
              </div>
            </div>
            
            {/* My Position (if joined) */}
            {hasJoined && myParticipation && (
              <div className="mt-4 sm:mt-6 p-3 sm:p-4 rounded-xl bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground">Your Position</p>
                    <div className="flex items-center gap-3 sm:gap-4 mt-1">
                      <span className="text-2xl sm:text-3xl font-bold text-foreground">
                        #{myRank >= 0 ? myRank + 1 : '-'}
                      </span>
                      <div className="h-8 w-px bg-border" />
                      <div>
                        <p className="text-xs text-muted-foreground">Balance</p>
                        <p className="text-sm sm:text-lg font-bold text-foreground">
                          ${myParticipation.tournament_balance.toLocaleString()}
                        </p>
                      </div>
                      <div className="h-8 w-px bg-border" />
                      <div>
                        <p className="text-xs text-muted-foreground">P/L</p>
                        <p className={`text-sm sm:text-lg font-bold ${myParticipation.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {myParticipation.total_profit >= 0 ? '+' : ''}${myParticipation.total_profit.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    {tournament.status === 'active' && (
                      <Button 
                        size="default"
                        className="w-full sm:w-auto"
                        onClick={() => navigate(`/tournament/${id}/trade`)}
                      >
                        Trade Now
                      </Button>
                    )}
                    {(tournament.status === 'upcoming' || tournament.status === 'active') && (
                      <Button 
                        size="default"
                        variant="outline"
                        className="w-full sm:w-auto"
                        onClick={() => rebuyMutation.mutate(tournament.id)}
                        disabled={rebuyMutation.isPending}
                      >
                        {rebuyMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4 mr-2" />
                        )}
                        Re-Buy {tournament.is_free ? '(Free)' : `($${tournament.entry_fee})`}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Join Button (if not joined) - for both upcoming and active tournaments */}
            {!hasJoined && (tournament.status === 'upcoming' || tournament.status === 'active') && (
              <div className="mt-6">
                <Button 
                  size="lg" 
                  className="w-full lg:w-auto"
                  onClick={() => joinMutation.mutate(tournament.id)}
                  disabled={joinMutation.isPending}
                >
                  {joinMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : tournament.status === 'active' ? (
                    <TrendingUp className="w-4 h-4 mr-2" />
                  ) : (
                    <Trophy className="w-4 h-4 mr-2" />
                  )}
                  {tournament.status === 'active' 
                    ? (tournament.is_free ? 'Join & Start Trading' : `Join & Trade ($${tournament.entry_fee})`)
                    : (tournament.is_free ? 'Join Tournament (Free)' : `Join Tournament ($${tournament.entry_fee})`)
                  }
                </Button>
              </div>
            )}
            
            {/* Start Trading Button - for joined users in active tournament (when position card is hidden) */}
            {hasJoined && tournament.status === 'active' && !myParticipation && (
              <div className="mt-6">
                <Button 
                  size="lg" 
                  className="w-full lg:w-auto bg-success hover:bg-success/90"
                  onClick={() => navigate(`/tournament/${id}/trade`)}
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Start Trading
                </Button>
              </div>
            )}
          </div>
          
          {/* ==================== FINISHED TOURNAMENT: WINNER UI ==================== */}
          {tournament.status === 'finished' && (
            <div className="space-y-6">
              {/* Winners Podium */}
              {participants && participants.length > 0 && (
                <div className="glass-card p-6">
                  <TournamentWinnersPodium 
                    participants={participants}
                    hideUsernames={tournament.hide_usernames}
                    currentUserId={user?.id}
                  />
                </div>
              )}

              {/* My Result (if participated) */}
              {hasJoined && myParticipation && (
                <TournamentMyResult 
                  participant={myParticipation}
                  tournament={tournament}
                  totalParticipants={participants?.length || 0}
                />
              )}

              {/* Prize Distribution Breakdown */}
              {prizes && prizes.length > 0 && participants && (
                <TournamentPrizeBreakdown 
                  prizes={prizes}
                  participants={participants}
                  totalPrizePool={tournament.prize_pool}
                  currentUserId={user?.id}
                />
              )}

              {/* Final Leaderboard */}
              {participants && participants.length > 0 && prizes && (
                <TournamentFinalLeaderboard 
                  participants={participants}
                  prizes={prizes}
                  hideUsernames={tournament.hide_usernames}
                  currentUserId={user?.id}
                />
              )}
            </div>
          )}
          
          {/* ==================== ACTIVE/UPCOMING TOURNAMENT: LIVE LEADERBOARD ==================== */}
          {tournament.status !== 'finished' && (
            <>
              {/* Leaderboard */}
              <div className="glass-card">
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    {tournament.status === 'active' ? 'Live Leaderboard' : 'Registered Participants'}
                  </h2>
                  {/* Real-time connection indicator */}
                  {tournament.status === 'active' && (
                    <div className="flex items-center gap-2">
                      {isConnected ? (
                        <Badge variant="outline" className="bg-success/10 text-success border-success/30 flex items-center gap-1.5">
                          <Wifi className="w-3 h-3" />
                          <span className="animate-pulse">● Live</span>
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-muted text-muted-foreground flex items-center gap-1.5">
                          <WifiOff className="w-3 h-3" />
                          Connecting...
                        </Badge>
                      )}
                      {lastUpdate && (
                        <span className="text-xs text-muted-foreground hidden sm:inline">
                          Updated {format(lastUpdate, 'HH:mm:ss')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                
                {loadingParticipants ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : participants?.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                    <p className="text-muted-foreground">No participants yet</p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Card Layout */}
                    <div className="sm:hidden divide-y divide-border/50">
                      {participants?.map((participant, index) => {
                        const winRate = participant.total_trades > 0 
                          ? (participant.winning_trades / participant.total_trades * 100).toFixed(1) 
                          : '0.0';
                        const isMe = participant.user_id === user?.id;
                        const prize = getPrizeForRank(index);
                        
                        return (
                          <div 
                            key={participant.id}
                            className={`p-3 ${isMe ? 'bg-primary/10' : ''}`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5">
                                  {getRankIcon(index)}
                                </div>
                                <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">
                                  {tournament.hide_usernames ? '?' : (participant.user_profile?.full_name?.[0] || 'U')}
                                </div>
                                <span className={`font-medium text-sm ${isMe ? 'text-primary' : 'text-foreground'}`}>
                                  {tournament.hide_usernames 
                                    ? `Trader #${index + 1}` 
                                    : (participant.user_profile?.full_name || 'Anonymous')}
                                </span>
                                {isMe && <Badge variant="outline" className="text-[10px] px-1 py-0">You</Badge>}
                              </div>
                              <span className={`text-sm font-bold ${participant.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                                {participant.total_profit >= 0 ? '+' : ''}${participant.total_profit.toLocaleString()}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground pl-9">
                              <span>{participant.total_trades} trades • {winRate}% win</span>
                              <span className="font-mono">${participant.tournament_balance.toLocaleString()}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table Layout */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border text-left">
                            <th className="p-4 text-muted-foreground font-medium">Rank</th>
                            <th className="p-4 text-muted-foreground font-medium">Trader</th>
                            <th className="p-4 text-muted-foreground font-medium text-center">Trades</th>
                            <th className="p-4 text-muted-foreground font-medium text-center">Win Rate</th>
                            <th className="p-4 text-muted-foreground font-medium text-right">Profit/Loss</th>
                            <th className="p-4 text-muted-foreground font-medium text-right">Balance</th>
                            <th className="p-4 text-muted-foreground font-medium text-right">Prize</th>
                          </tr>
                        </thead>
                        <tbody>
                          {participants?.map((participant, index) => {
                            const winRate = participant.total_trades > 0 
                              ? (participant.winning_trades / participant.total_trades * 100).toFixed(1) 
                              : '0.0';
                            const isMe = participant.user_id === user?.id;
                            const prize = getPrizeForRank(index);
                            
                            return (
                              <tr 
                                key={participant.id} 
                                className={`border-b border-border/50 ${isMe ? 'bg-primary/10' : 'hover:bg-secondary/50'}`}
                              >
                                <td className="p-4">
                                  <div className="flex items-center gap-2">
                                    {getRankIcon(index)}
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold">
                                      {tournament.hide_usernames 
                                        ? '?' 
                                        : (participant.user_profile?.full_name?.[0] || 'U')}
                                    </div>
                                    <span className={`font-medium ${isMe ? 'text-primary' : 'text-foreground'}`}>
                                      {tournament.hide_usernames 
                                        ? `Trader #${index + 1}` 
                                        : (participant.user_profile?.full_name || 'Anonymous')}
                                      {isMe && <Badge variant="outline" className="ml-2 text-xs">You</Badge>}
                                    </span>
                                  </div>
                                </td>
                                <td className="p-4 text-center">{participant.total_trades}</td>
                                <td className="p-4 text-center">
                                  <span className={parseFloat(winRate) >= 50 ? 'text-success' : 'text-muted-foreground'}>
                                    {winRate}%
                                  </span>
                                </td>
                                <td className="p-4 text-right">
                                  <span className={`flex items-center justify-end gap-1 ${participant.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                                    {participant.total_profit >= 0 ? (
                                      <TrendingUp className="w-4 h-4" />
                                    ) : (
                                      <TrendingDown className="w-4 h-4" />
                                    )}
                                    {participant.total_profit >= 0 ? '+' : ''}${participant.total_profit.toLocaleString()}
                                  </span>
                                </td>
                                <td className="p-4 text-right font-mono font-medium">
                                  ${participant.tournament_balance.toLocaleString()}
                                </td>
                                <td className="p-4 text-right">
                                  {prize > 0 ? (
                                    <span className="text-success font-semibold">${prize.toLocaleString()}</span>
                                  ) : (
                                    <span className="text-muted-foreground">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
              
              {/* Prize Structure (for non-finished) */}
              {prizes && prizes.length > 0 && (
                <div className="glass-card p-4 sm:p-6">
                  <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                    <Award className="w-5 h-5 text-warning" />
                    Prize Structure
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {prizes.map((prize, index) => (
                      <div 
                        key={prize.id}
                        className={`p-4 rounded-xl border ${
                          index === 0 
                            ? 'bg-yellow-500/10 border-yellow-500/30' 
                            : index === 1 
                            ? 'bg-gray-400/10 border-gray-400/30'
                            : index === 2
                            ? 'bg-amber-600/10 border-amber-600/30'
                            : 'bg-secondary/50 border-border'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {index === 0 && <Crown className="w-5 h-5 text-yellow-500" />}
                          {index === 1 && <Medal className="w-5 h-5 text-gray-400" />}
                          {index === 2 && <Award className="w-5 h-5 text-amber-600" />}
                          <span className="font-medium">
                            {prize.rank_from === prize.rank_to 
                              ? `Rank #${prize.rank_from}`
                              : `Rank #${prize.rank_from} - #${prize.rank_to}`}
                          </span>
                        </div>
                        <p className="text-2xl font-bold text-success">${prize.prize_amount.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default TournamentDetailPage;
