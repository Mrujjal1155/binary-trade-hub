import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTournamentTrading } from '@/contexts/TournamentTradingContext';
import { useTournamentParticipants } from '@/hooks/useTournaments';
import { Trophy, Clock, ArrowLeft, Users, Wallet } from 'lucide-react';
import { differenceInSeconds } from 'date-fns';

const TournamentTradingTopBar: React.FC = () => {
  const navigate = useNavigate();
  const { tournament, participant } = useTournamentTrading();
  const [countdown, setCountdown] = useState<string>('');
  
  // Get participant count
  const { data: participants } = useTournamentParticipants(tournament?.id);
  const participantCount = participants?.length || 0;

  useEffect(() => {
    if (!tournament) return;

    const updateCountdown = () => {
      const now = new Date();
      const end = new Date(tournament.end_time);
      const diff = differenceInSeconds(end, now);

      if (diff <= 0) {
        setCountdown('Ended');
        return;
      }

      const hours = Math.floor(diff / 3600);
      const minutes = Math.floor((diff % 3600) / 60);
      const seconds = diff % 60;
      setCountdown(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [tournament]);

  if (!tournament) return null;

  // Show loading state if participant data is not yet available
  const balance = participant?.tournament_balance ?? tournament.initial_balance;
  const profit = participant?.total_profit ?? 0;
  const rank = participant?.current_rank ?? null;

  return (
    <div className="bg-gradient-to-r from-primary/20 to-accent/20 border-b border-primary/30">
      {/* Main Row */}
      <div className="flex items-center justify-between px-3 py-2">
        {/* Back + Tournament Name */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/tournament/${tournament.id}`)}
            className="p-1.5 rounded-lg hover:bg-primary/20 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            <span className="font-semibold text-foreground text-sm truncate max-w-[100px]">
              {tournament.name}
            </span>
          </div>
        </div>

        {/* Participant Count */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-muted/50 border border-border/50">
          <Users className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">
            {participantCount}
          </span>
        </div>

        {/* Countdown Timer */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-destructive/20 border border-destructive/30">
          <Clock className="w-3.5 h-3.5 text-destructive" />
          <span className="font-mono font-bold text-sm text-destructive">
            {countdown}
          </span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="flex items-center justify-between px-3 py-2 bg-card/50 border-t border-border/30">
        {/* Tournament Balance */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
            <Wallet className="w-4 h-4 text-primary" />
            <span className="font-mono font-bold text-foreground">
              ${balance.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Profit/Loss & Rank */}
        <div className="flex items-center gap-3">
          <div className={`text-sm font-semibold ${profit >= 0 ? 'text-success' : 'text-destructive'}`}>
            {profit >= 0 ? '+' : ''}${profit.toLocaleString()}
          </div>
          {rank && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Trophy className="w-3.5 h-3.5" />
              <span>#{rank}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TournamentTradingTopBar;
