import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMyParticipation, Tournament } from '@/hooks/useTournaments';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Trophy, Users, Clock, DollarSign, PlayCircle,
  CheckCircle, Timer, Loader2, ChevronRight
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

const useCountdown = (targetDate: string) => {
  const [timeLeft, setTimeLeft] = useState(() => {
    const diff = new Date(targetDate).getTime() - Date.now();
    return Math.max(0, Math.floor(diff / 1000));
  });

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      const diff = new Date(targetDate).getTime() - Date.now();
      const secs = Math.max(0, Math.floor(diff / 1000));
      setTimeLeft(secs);
      if (secs <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const days = Math.floor(timeLeft / 86400);
  const hours = Math.floor((timeLeft % 86400) / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;

  return { days, hours, minutes, seconds, isExpired: timeLeft <= 0 };
};

const CountdownDisplay: React.FC<{ targetDate: string; label: string }> = ({ targetDate, label }) => {
  const { days, hours, minutes, seconds, isExpired } = useCountdown(targetDate);
  if (isExpired) return null;

  const units = [
    { value: days, label: 'd' },
    { value: hours, label: 'h' },
    { value: minutes, label: 'm' },
    { value: seconds, label: 's' },
  ].filter((u, i) => days > 0 ? true : i > 0);

  return (
    <div className="mb-2.5 sm:mb-3 p-1.5 sm:p-2 rounded-lg bg-primary/5 border border-primary/10">
      <p className="text-[10px] sm:text-[11px] text-muted-foreground mb-1 text-center">{label}</p>
      <div className="flex items-center justify-center gap-1 sm:gap-1.5">
        {units.map((u, i) => (
          <React.Fragment key={u.label}>
            <div className="flex flex-col items-center">
              <span className="text-sm sm:text-base lg:text-lg font-bold font-mono text-foreground leading-none">
                {String(u.value).padStart(2, '0')}
              </span>
              <span className="text-[9px] sm:text-[10px] text-muted-foreground">{u.label}</span>
            </div>
            {i < units.length - 1 && (
              <span className="text-xs sm:text-sm text-muted-foreground font-bold -mt-2">:</span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

interface TournamentCardProps {
  tournament: Tournament;
  onJoin: () => void;
  onView: () => void;
  isJoining: boolean;
}

const TournamentCard: React.FC<TournamentCardProps> = ({ tournament, onJoin, onView, isJoining }) => {
  const { user } = useAuth();
  const { data: myParticipation } = useMyParticipation(tournament.id);
  
  const getStatusBadge = () => {
    switch (tournament.status) {
      case 'active':
        return <Badge className="bg-success/20 text-success border-success/30 text-[10px] sm:text-xs">🔴 LIVE</Badge>;
      case 'upcoming':
        return <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] sm:text-xs">Upcoming</Badge>;
      case 'finished':
        return <Badge variant="secondary" className="text-[10px] sm:text-xs">Finished</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px] sm:text-xs">{tournament.status}</Badge>;
    }
  };
  
  const getTimeInfo = () => {
    const startTime = new Date(tournament.start_time);
    const endTime = new Date(tournament.end_time);
    
    if (tournament.status === 'active') {
      return `Ends ${formatDistanceToNow(endTime, { addSuffix: true })}`;
    } else if (tournament.status === 'upcoming') {
      return `Starts ${formatDistanceToNow(startTime, { addSuffix: true })}`;
    } else {
      return `Ended ${format(endTime, 'MMM d, yyyy')}`;
    }
  };
  
  const hasJoined = !!myParticipation;
  
  return (
    <div className="glass-card p-3 sm:p-4 lg:p-5 hover:border-primary/30 transition-all group">
      {/* Header */}
      <div className="flex items-start justify-between mb-2.5 sm:mb-3">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-lg sm:rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center flex-shrink-0 group-hover:from-primary/30 group-hover:to-accent/30 transition-colors">
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5 lg:w-5 lg:h-5 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground text-[13px] sm:text-sm lg:text-base truncate leading-tight">{tournament.name}</h3>
            <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">{getTimeInfo()}</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 mb-2.5 sm:mb-3">
        <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm bg-secondary/30 rounded-md px-2 py-1.5">
          <DollarSign className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-success flex-shrink-0" />
          <span className="text-muted-foreground hidden xs:inline">Prize:</span>
          <span className="font-semibold text-success">${tournament.prize_pool.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm bg-secondary/30 rounded-md px-2 py-1.5">
          <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-primary flex-shrink-0" />
          <span className="font-semibold">{tournament.participant_count || 0}</span>
          {tournament.max_participants && (
            <span className="text-muted-foreground">/{tournament.max_participants}</span>
          )}
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm bg-secondary/30 rounded-md px-2 py-1.5">
          <Timer className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-warning flex-shrink-0" />
          <span className={`font-semibold ${tournament.is_free ? 'text-success' : 'text-foreground'}`}>
            {tournament.is_free ? 'FREE' : `$${tournament.entry_fee}`}
          </span>
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs lg:text-sm bg-secondary/30 rounded-md px-2 py-1.5">
          <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted-foreground flex-shrink-0" />
          <span className="font-semibold">${tournament.initial_balance.toLocaleString()}</span>
        </div>
      </div>
      
      {/* Countdown Timer for active/upcoming */}
      {(tournament.status === 'active' || tournament.status === 'upcoming') && (
        <CountdownDisplay 
          targetDate={tournament.status === 'active' ? tournament.end_time : tournament.start_time}
          label={tournament.status === 'active' ? 'Ends in' : 'Starts in'}
        />
      )}
      
      {/* Description */}
      {tournament.description && (
        <p className="text-[11px] sm:text-xs text-muted-foreground mb-2.5 sm:mb-3 line-clamp-2">
          {tournament.description}
        </p>
      )}
      
      {/* Actions */}
      <div className="flex gap-2">
        {hasJoined ? (
          <>
            <Button 
              className="flex-1 h-8 sm:h-9 text-xs sm:text-sm"
              onClick={onView}
            >
              <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-1.5" />
              {tournament.status === 'active' ? 'Trade Now' : 'View Details'}
            </Button>
            <Badge variant="outline" className="flex items-center gap-1 px-1.5 sm:px-2 text-[10px] sm:text-xs h-8 sm:h-9">
              <CheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-success" />
              Joined
            </Badge>
          </>
        ) : (tournament.status === 'upcoming' || tournament.status === 'active') ? (
          <Button 
            className="flex-1 h-8 sm:h-9 text-xs sm:text-sm"
            onClick={onJoin}
            disabled={isJoining}
          >
            {isJoining ? (
              <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-1.5 animate-spin" />
            ) : (
              <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-1.5" />
            )}
            {tournament.status === 'active' ? 'Join & Trade' : 'Join Tournament'}
          </Button>
        ) : (
          <Button 
            variant="outline"
            className="flex-1 h-8 sm:h-9 text-xs sm:text-sm"
            onClick={onView}
          >
            View Results
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-1 sm:ml-1.5" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default TournamentCard;
