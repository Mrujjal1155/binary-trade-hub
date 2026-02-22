import React from 'react';
import { Trophy, DollarSign, Users, Award, Medal, Crown, Gift, PartyPopper } from 'lucide-react';
import { TournamentPrize, TournamentParticipant } from '@/hooks/useTournaments';
import { Progress } from '@/components/ui/progress';

interface TournamentPrizeBreakdownProps {
  prizes: TournamentPrize[];
  participants: TournamentParticipant[];
  totalPrizePool: number;
  currentUserId?: string;
}

const TournamentPrizeBreakdown: React.FC<TournamentPrizeBreakdownProps> = ({
  prizes,
  participants,
  totalPrizePool,
  currentUserId,
}) => {
  const getRankIcon = (rankFrom: number) => {
    if (rankFrom === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rankFrom === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rankFrom === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <Gift className="w-5 h-5 text-primary" />;
  };

  const getRankLabel = (rankFrom: number, rankTo: number) => {
    if (rankFrom === rankTo) return `#${rankFrom}`;
    return `#${rankFrom} - #${rankTo}`;
  };

  const getWinnerForRank = (rankFrom: number, rankTo: number) => {
    return participants.filter((p, index) => {
      const rank = index + 1;
      return rank >= rankFrom && rank <= rankTo;
    });
  };

  const totalDistributed = prizes.reduce((sum, p) => {
    const winnersInRange = Math.min(p.rank_to - p.rank_from + 1, participants.length - p.rank_from + 1);
    return sum + (p.prize_amount * Math.max(0, winnersInRange));
  }, 0);

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-success" />
          Prize Distribution
        </h3>
        <div className="text-right">
          <p className="text-2xl font-bold text-success">${totalPrizePool.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Total Prize Pool</p>
        </div>
      </div>

      {/* Distribution Progress */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-muted-foreground">Distributed</span>
          <span className="font-medium text-foreground">
            ${totalDistributed.toLocaleString()} / ${totalPrizePool.toLocaleString()}
          </span>
        </div>
        <Progress value={(totalDistributed / totalPrizePool) * 100} className="h-2" />
      </div>

      {/* Prize Tiers */}
      <div className="space-y-3">
        {prizes.map((prize) => {
          const winners = getWinnerForRank(prize.rank_from, prize.rank_to);
          const isUserWinner = winners.some(w => w.user_id === currentUserId);
          const percentage = (prize.prize_amount / totalPrizePool) * 100;

          return (
            <div 
              key={prize.id}
              className={`p-4 rounded-xl border transition-colors ${
                isUserWinner 
                  ? 'bg-success/10 border-success/30' 
                  : 'bg-secondary/30 border-border/50 hover:border-border'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getRankIcon(prize.rank_from)}
                  <div>
                    <p className={`font-semibold ${isUserWinner ? 'text-success' : 'text-foreground'}`}>
                      {getRankLabel(prize.rank_from, prize.rank_to)}
                      {isUserWinner && <span className="ml-2 text-xs inline-flex items-center gap-0.5"><PartyPopper className="w-3 h-3" /> You!</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {winners.length > 0 
                        ? `${winners.length} winner${winners.length > 1 ? 's' : ''}`
                        : 'No winners'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold text-lg ${isUserWinner ? 'text-success' : 'text-foreground'}`}>
                    ${prize.prize_amount.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {percentage.toFixed(1)}% of pool
                  </p>
                </div>
              </div>

              {/* Winners list for this tier */}
              {winners.length > 0 && (
                <div className="mt-3 pt-3 border-t border-border/30">
                  <div className="flex flex-wrap gap-2">
                    {winners.slice(0, 5).map((winner, idx) => (
                      <div 
                        key={winner.id}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${
                          winner.user_id === currentUserId 
                            ? 'bg-success/20 text-success' 
                            : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        <span className="font-medium">
                          #{prize.rank_from + idx}
                        </span>
                        <span>
                          {winner.user_profile?.full_name?.split(' ')[0] || 'Anonymous'}
                        </span>
                      </div>
                    ))}
                    {winners.length > 5 && (
                      <span className="px-2 py-1 text-xs text-muted-foreground">
                        +{winners.length - 5} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TournamentPrizeBreakdown;
