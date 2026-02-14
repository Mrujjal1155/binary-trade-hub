import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';

export const useMyLeaderboardPosition = (period: string) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Realtime: invalidate on trades/leaderboard changes
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('my-position-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trades', filter: `user_id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['my-leaderboard-position', period, user.id] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leaderboard_entries' }, () => {
        queryClient.invalidateQueries({ queryKey: ['my-leaderboard-position', period, user.id] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, period, queryClient]);

  return useQuery({
    queryKey: ['my-leaderboard-position', period, user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      const { data, error } = await (supabase.rpc as any)('get_my_leaderboard_position', {
        p_user_id: user.id,
        p_period: period,
      });

      if (error) {
        console.error('Error fetching position:', error);
        return null;
      }

      // RPC returns JSON - could be object directly or stringified
      const result = typeof data === 'string' ? JSON.parse(data) : data;
      if (!result) return null;
      
      return {
        profit: result.profit ?? 0,
        trades: result.trades ?? 0,
        winRate: result.win_rate ?? 0,
        position: result.position,
        copyTrades: result.copy_trades ?? 0,
        regularTrades: result.regular_trades ?? 0,
      };
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
  });
};
