import React from 'react';
import { Trophy, Crown, Medal, Award, TrendingUp, TrendingDown, Percent, CheckCircle2, Sparkles } from 'lucide-react';
import { TournamentParticipant, TournamentPrize } from '@/hooks/useTournaments';
import { Badge } from '@/components/ui/badge';

interface TournamentFinalLeaderboardProps {
  participants: TournamentParticipant[];
  prizes: TournamentPrize[];
  hideUsernames?: boolean;
  currentUserId?: string;
}

const TournamentFinalLeaderboard: React.FC<TournamentFinalLeaderboardProps> = ({
  participants,
  prizes,
  hideUsernames = false,
  currentUserId,
}) => {
  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Award className="w-5 h-5 text-amber-500" />;
    return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-muted-foreground">{rank}</span>;
  };

  const getPrizeForRank = (rank: number) => {
    const prize = prizes.find(p => rank >= p.rank_from && rank <= p.rank_to);
    return prize?.prize_amount || 0;
  };

  const getDisplayName = (participant: TournamentParticipant, rank: number) => {
    if (hideUsernames) return `Trader #${rank}`;
    return participant.user_profile?.full_name || `Trader #${rank}`;
  };

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-4 border-b border-border bg-gradient-to-r from-primary/10 to-transparent">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Trophy className="w-5 h-5 text-primary" />
          Final Leaderboard
        </h3>
      </div>

      {/* Mobile Card Layout */}
      <div className="sm:hidden divide-y divide-border/50">
        {participants.map((participant, index) => {
          const rank = index + 1;
          const winRate = participant.total_trades > 0 
            ? (participant.winning_trades / participant.total_trades * 100) 
            : 0;
          const prize = getPrizeForRank(rank);
          const isMe = participant.user_id === currentUserId;
          const isWinner = prize > 0;

          return (
            <div 
              key={participant.id}
              className={`p-3 ${isMe ? 'bg-primary/10' : isWinner ? 'bg-success/5' : ''}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  {getRankIcon(rank)}
                  {isWinner && rank <= 3 && <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" />}
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    rank === 1 ? 'bg-yellow-400/20 text-yellow-400' :
                    rank === 2 ? 'bg-gray-400/20 text-gray-400' :
                    rank === 3 ? 'bg-amber-500/20 text-amber-500' :
                    'bg-primary/20 text-primary'
                  }`}>
                    {hideUsernames ? '?' : (participant.user_profile?.full_name?.[0] || 'U')}
                  </div>
                  <div>
                    <p className={`font-medium text-sm ${isMe ? 'text-primary' : 'text-foreground'}`}>
                      {getDisplayName(participant, rank)}
                    </p>
                    {isMe && <Badge variant="outline" className="text-[10px] px-1 py-0">You</Badge>}
                  </div>
                </div>
                <div className="text-right">
                  {prize > 0 ? (
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-sm text-success">${prize.toLocaleString()}</span>
                      {participant.prize_credited && <CheckCircle2 className="w-3 h-3 text-success" />}
                    </div>
                  ) : (
                    <span className={`text-sm font-bold ${participant.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {participant.total_profit >= 0 ? '+' : ''}${participant.total_profit.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground pl-9">
                <span>{participant.total_trades} trades • {winRate.toFixed(1)}% win</span>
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
            <tr className="border-b border-border bg-secondary/30">
              <th className="p-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Rank</th>
              <th className="p-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Trader</th>
              <th className="p-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">Trades</th>
              <th className="p-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">Win Rate</th>
              <th className="p-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">P/L</th>
              <th className="p-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Balance</th>
              <th className="p-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Prize</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {participants.map((participant, index) => {
              const rank = index + 1;
              const winRate = participant.total_trades > 0 
                ? (participant.winning_trades / participant.total_trades * 100) 
                : 0;
              const prize = getPrizeForRank(rank);
              const isMe = participant.user_id === currentUserId;
              const isWinner = prize > 0;

              return (
                <tr 
                  key={participant.id}
                  className={`transition-colors ${
                    isMe ? 'bg-primary/10 hover:bg-primary/15' 
                    : isWinner ? 'bg-success/5 hover:bg-success/10' 
                    : 'hover:bg-secondary/50'
                  }`}
                >
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      {getRankIcon(rank)}
                      {isWinner && rank <= 3 && <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-pulse" />}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                        rank === 1 ? 'bg-yellow-400/20 text-yellow-400' :
                        rank === 2 ? 'bg-gray-400/20 text-gray-400' :
                        rank === 3 ? 'bg-amber-500/20 text-amber-500' :
                        'bg-primary/20 text-primary'
                      }`}>
                        {hideUsernames ? '?' : (participant.user_profile?.full_name?.[0] || 'U')}
                      </div>
                      <div>
                        <p className={`font-medium ${isMe ? 'text-primary' : 'text-foreground'}`}>
                          {getDisplayName(participant, rank)}
                        </p>
                        {isMe && <Badge variant="outline" className="text-[10px] px-1 py-0">You</Badge>}
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-center">
                    <span className="text-foreground">{participant.total_trades}</span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={winRate >= 50 ? 'text-success' : 'text-muted-foreground'}>
                      {winRate.toFixed(1)}%
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className={`flex items-center justify-end gap-1 font-medium ${
                      participant.total_profit >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {participant.total_profit >= 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      {participant.total_profit >= 0 ? '+' : ''}${participant.total_profit.toLocaleString()}
                    </div>
                  </td>
                  <td className="p-3 text-right">
                    <span className="font-mono font-medium text-foreground">
                      ${participant.tournament_balance.toLocaleString()}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {prize > 0 ? (
                      <div className="flex items-center justify-end gap-1">
                        <span className="font-bold text-success">${prize.toLocaleString()}</span>
                        {participant.prize_credited && <CheckCircle2 className="w-4 h-4 text-success" />}
                      </div>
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

      {participants.length === 0 && (
        <div className="p-12 text-center">
          <Trophy className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">No participants in this tournament</p>
        </div>
      )}
    </div>
  );
};

export default TournamentFinalLeaderboard;
