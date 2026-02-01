import React from 'react';
import { Crown, Medal, Award, Trophy, Sparkles } from 'lucide-react';
import { TournamentParticipant } from '@/hooks/useTournaments';

interface TournamentWinnersPodiumProps {
  participants: TournamentParticipant[];
  hideUsernames?: boolean;
  currentUserId?: string;
}

const TournamentWinnersPodium: React.FC<TournamentWinnersPodiumProps> = ({
  participants,
  hideUsernames = false,
  currentUserId,
}) => {
  const top3 = participants.slice(0, 3);
  
  if (top3.length === 0) return null;

  const getDisplayName = (participant: TournamentParticipant, rank: number) => {
    if (hideUsernames) return `Trader #${rank}`;
    return participant.user_profile?.full_name || `Trader #${rank}`;
  };

  const getInitials = (participant: TournamentParticipant) => {
    if (hideUsernames) return '?';
    const name = participant.user_profile?.full_name;
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  };

  const isCurrentUser = (participant: TournamentParticipant) => {
    return participant.user_id === currentUserId;
  };

  // Reorder for podium display: [2nd, 1st, 3rd]
  const podiumOrder = top3.length >= 3 
    ? [top3[1], top3[0], top3[2]] 
    : top3.length === 2 
      ? [null, top3[0], top3[1]]
      : [null, top3[0], null];

  const podiumConfig = [
    { 
      height: 'h-24', 
      rank: 2, 
      color: 'from-gray-400 to-gray-500',
      bgColor: 'bg-gradient-to-t from-gray-600/30 to-gray-500/10',
      icon: Medal,
      iconColor: 'text-gray-300',
      size: 'w-20 h-20',
    },
    { 
      height: 'h-32', 
      rank: 1, 
      color: 'from-yellow-400 to-amber-500',
      bgColor: 'bg-gradient-to-t from-yellow-600/30 to-amber-500/10',
      icon: Crown,
      iconColor: 'text-yellow-400',
      size: 'w-24 h-24',
    },
    { 
      height: 'h-20', 
      rank: 3, 
      color: 'from-amber-600 to-amber-700',
      bgColor: 'bg-gradient-to-t from-amber-700/30 to-amber-600/10',
      icon: Award,
      iconColor: 'text-amber-500',
      size: 'w-18 h-18',
    },
  ];

  return (
    <div className="relative py-8">
      {/* Celebration background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-10 right-1/4 w-24 h-24 bg-primary/10 rounded-full blur-2xl animate-pulse delay-300" />
      </div>

      {/* Trophy header */}
      <div className="text-center mb-8 relative">
        <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border border-yellow-500/30 mb-4">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <span className="font-bold text-yellow-400">WINNERS</span>
          <Sparkles className="w-4 h-4 text-yellow-400" />
        </div>
      </div>

      {/* Podium */}
      <div className="flex items-end justify-center gap-2 sm:gap-4 relative z-10">
        {podiumOrder.map((participant, index) => {
          const config = podiumConfig[index];
          const Icon = config.icon;
          
          if (!participant) {
            return <div key={index} className="w-24 sm:w-32" />;
          }

          const isMe = isCurrentUser(participant);
          
          return (
            <div key={participant.id} className="flex flex-col items-center">
              {/* Avatar and Info */}
              <div className={`relative mb-2 ${isMe ? 'ring-4 ring-primary ring-offset-2 ring-offset-background rounded-full' : ''}`}>
                <div className={`${config.size} rounded-full bg-gradient-to-br ${config.color} flex items-center justify-center shadow-lg relative overflow-hidden`}>
                  <span className="text-white font-bold text-lg sm:text-xl">
                    {getInitials(participant)}
                  </span>
                  {/* Shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent" />
                </div>
                {/* Crown/Medal icon */}
                <div className={`absolute -top-2 -right-2 ${config.iconColor}`}>
                  <Icon className="w-6 h-6 drop-shadow-lg" />
                </div>
              </div>

              {/* Name */}
              <p className={`font-semibold text-sm sm:text-base text-center mb-1 ${isMe ? 'text-primary' : 'text-foreground'}`}>
                {getDisplayName(participant, config.rank)}
                {isMe && <span className="text-xs ml-1">(You)</span>}
              </p>

              {/* Prize */}
              {participant.prize_won > 0 && (
                <p className="text-success font-bold text-sm sm:text-base mb-2">
                  ${participant.prize_won.toLocaleString()}
                </p>
              )}

              {/* Profit */}
              <p className={`text-xs sm:text-sm ${participant.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                {participant.total_profit >= 0 ? '+' : ''}${participant.total_profit.toLocaleString()}
              </p>

              {/* Podium stand */}
              <div className={`w-24 sm:w-32 ${config.height} ${config.bgColor} rounded-t-lg mt-3 flex items-center justify-center border-t border-x border-border/50`}>
                <span className="text-3xl sm:text-4xl font-bold text-foreground/20">
                  {config.rank}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TournamentWinnersPodium;
