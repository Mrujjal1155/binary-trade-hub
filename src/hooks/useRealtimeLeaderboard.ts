import { useEffect, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TournamentParticipant } from './useTournaments';

interface UseRealtimeLeaderboardOptions {
  tournamentId: string | undefined;
  enabled?: boolean;
}

export function useRealtimeLeaderboard({ tournamentId, enabled = true }: UseRealtimeLeaderboardOptions) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const refetchLeaderboard = useCallback(() => {
    if (tournamentId) {
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['my-tournament-participation', tournamentId] });
      setLastUpdate(new Date());
    }
  }, [queryClient, tournamentId]);

  useEffect(() => {
    if (!tournamentId || !enabled) return;

    // Subscribe to participant changes (balance, trades, profit updates)
    const participantsChannel = supabase
      .channel(`tournament-leaderboard-${tournamentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tournament_participants',
          filter: `tournament_id=eq.${tournamentId}`,
        },
        (payload) => {
          console.log('[Realtime] Participant update:', payload.eventType);
          refetchLeaderboard();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tournament_trades',
          filter: `tournament_id=eq.${tournamentId}`,
        },
        (payload) => {
          console.log('[Realtime] Trade update:', payload.eventType);
          // Small delay to allow participant stats to update
          setTimeout(refetchLeaderboard, 500);
        }
      )
      .subscribe((status) => {
        console.log('[Realtime] Subscription status:', status);
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      console.log('[Realtime] Unsubscribing from tournament:', tournamentId);
      supabase.removeChannel(participantsChannel);
      setIsConnected(false);
    };
  }, [tournamentId, enabled, refetchLeaderboard]);

  return {
    isConnected,
    lastUpdate,
    refetch: refetchLeaderboard,
  };
}

// Hook for real-time tournament status updates
export function useRealtimeTournamentStatus(tournamentId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!tournamentId) return;

    const channel = supabase
      .channel(`tournament-status-${tournamentId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tournaments',
          filter: `id=eq.${tournamentId}`,
        },
        (payload) => {
          console.log('[Realtime] Tournament status update:', payload.new);
          queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
          queryClient.invalidateQueries({ queryKey: ['tournaments'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId, queryClient]);
}
