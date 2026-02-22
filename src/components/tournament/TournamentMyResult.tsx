import React from 'react';
import { Trophy, TrendingUp, TrendingDown, Target, Award, Medal, Percent, BarChart3, Sparkles, PartyPopper } from 'lucide-react';
import { TournamentParticipant, Tournament } from '@/hooks/useTournaments';
import { Badge } from '@/components/ui/badge';

interface TournamentMyResultProps {
  participant: TournamentParticipant;
  tournament: Tournament;
  totalParticipants: number;
}

const TournamentMyResult: React.FC<TournamentMyResultProps> = ({
  participant,
  tournament,
  totalParticipants,
}) => {
  const winRate = participant.total_trades > 0 
    ? (participant.winning_trades / participant.total_trades * 100) 
    : 0;

  const profitPercent = tournament.initial_balance > 0
    ? ((participant.tournament_balance - tournament.initial_balance) / tournament.initial_balance * 100)
    : 0;

  const isWinner = participant.prize_won > 0;
  const rank = participant.final_rank || participant.current_rank || totalParticipants;

  const getRankBadge = () => {
    if (rank === 1) return { icon: Trophy, color: 'text-yellow-400 bg-yellow-400/20', label: '1st Place' };
    if (rank === 2) return { icon: Medal, color: 'text-gray-400 bg-gray-400/20', label: '2nd Place' };
    if (rank === 3) return { icon: Award, color: 'text-amber-500 bg-amber-500/20', label: '3rd Place' };
    if (rank <= 10) return { icon: Target, color: 'text-primary bg-primary/20', label: `Top 10` };
    return { icon: BarChart3, color: 'text-muted-foreground bg-muted', label: `Rank #${rank}` };
  };

  const rankBadge = getRankBadge();
  const RankIcon = rankBadge.icon;

  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 ${
      isWinner 
        ? 'bg-gradient-to-br from-success/20 via-success/10 to-transparent border-2 border-success/30' 
        : 'bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/30'
    }`}>
      {/* Decorative elements for winners */}
      {isWinner && (
        <>
          <div className="absolute top-0 right-0 w-32 h-32 bg-success/10 rounded-full blur-3xl" />
          <Sparkles className="absolute top-4 right-4 w-6 h-6 text-success/50 animate-pulse" />
        </>
      )}

      <div className="relative">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Your Result</h3>
            <p className="text-sm text-muted-foreground">{tournament.name}</p>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${rankBadge.color}`}>
            <RankIcon className="w-4 h-4" />
            <span className="font-bold text-sm">{rankBadge.label}</span>
          </div>
        </div>

        {/* Main Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Final Rank */}
          <div className="text-center p-4 rounded-xl bg-card/50">
            <p className="text-4xl font-bold text-foreground mb-1">#{rank}</p>
            <p className="text-xs text-muted-foreground">of {totalParticipants}</p>
          </div>

          {/* Final Balance */}
          <div className="text-center p-4 rounded-xl bg-card/50">
            <p className="text-2xl font-bold text-foreground mb-1">
              ${participant.tournament_balance.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Final Balance</p>
          </div>

          {/* Profit/Loss */}
          <div className="text-center p-4 rounded-xl bg-card/50">
            <div className={`flex items-center justify-center gap-1 text-2xl font-bold mb-1 ${
              participant.total_profit >= 0 ? 'text-success' : 'text-destructive'
            }`}>
              {participant.total_profit >= 0 ? (
                <TrendingUp className="w-5 h-5" />
              ) : (
                <TrendingDown className="w-5 h-5" />
              )}
              {participant.total_profit >= 0 ? '+' : ''}${Math.abs(participant.total_profit).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {profitPercent >= 0 ? '+' : ''}{profitPercent.toFixed(1)}%
            </p>
          </div>

          {/* Prize Won */}
          <div className="text-center p-4 rounded-xl bg-card/50">
            {isWinner ? (
              <>
                <p className="text-2xl font-bold text-success mb-1">
                  ${participant.prize_won.toLocaleString()}
                </p>
                <p className="text-xs text-success flex items-center justify-center gap-1"><PartyPopper className="w-3.5 h-3.5" /> Prize Won!</p>
              </>
            ) : (
              <>
                <p className="text-2xl font-bold text-muted-foreground mb-1">$0</p>
                <p className="text-xs text-muted-foreground">No Prize</p>
              </>
            )}
          </div>
        </div>

        {/* Trading Stats */}
        <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-card/30">
          <div className="text-center">
            <p className="text-lg font-bold text-foreground">{participant.total_trades}</p>
            <p className="text-xs text-muted-foreground">Total Trades</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-success">{participant.winning_trades}</p>
            <p className="text-xs text-muted-foreground">Won</p>
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-1">
              <p className={`text-lg font-bold ${winRate >= 50 ? 'text-success' : 'text-destructive'}`}>
                {winRate.toFixed(1)}%
              </p>
              <Percent className="w-3 h-3 text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground">Win Rate</p>
          </div>
        </div>

        {/* Prize Credit Status */}
        {isWinner && (
          <div className="mt-4 p-3 rounded-lg bg-success/10 border border-success/20">
            <div className="flex items-center gap-2">
              {participant.prize_credited ? (
                <>
                  <Badge className="bg-success text-white">Credited</Badge>
                  <span className="text-sm text-success">
                    Prize has been added to your real wallet!
                  </span>
                </>
              ) : (
                <>
                  <Badge variant="outline" className="border-warning text-warning">Pending</Badge>
                  <span className="text-sm text-muted-foreground">
                    Prize will be credited shortly
                  </span>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TournamentMyResult;
