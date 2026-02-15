import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export interface LeaderboardEntry {
  id: string;
  user_id: string | null;
  username: string;
  avatar_initials: string;
  avatar_url: string | null;
  profit: number;
  trades_count: number;
  win_rate: number;
  is_default: boolean;
  period: string;
  is_active: boolean;
  country_code: string | null;
  created_at: string;
  updated_at: string;
  regular_trades: number;
  copy_trades: number;
}

export const useLeaderboard = (period: string = 'daily') => {
  const queryClient = useQueryClient();

  // Realtime updates - only listen to leaderboard_entries changes
  // Removed trades listener to prevent excessive invalidations on every trade
  useEffect(() => {
    const channel = supabase
      .channel('leaderboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leaderboard_entries' }, () => {
        queryClient.invalidateQueries({ queryKey: ['leaderboard', period] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [period, queryClient]);

  return useQuery({
    queryKey: ['leaderboard', period],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc('get_combined_leaderboard', { p_period: period });

      if (error) {
        console.error('Error fetching leaderboard:', error);
        return [];
      }

      return (data || []).map((entry: any) => ({
        ...entry,
        period,
        is_active: true,
        created_at: '',
        updated_at: '',
        user_id: entry.is_default ? null : entry.id,
        regular_trades: entry.regular_trades ?? entry.trades_count ?? 0,
        copy_trades: entry.copy_trades ?? 0,
      })) as LeaderboardEntry[];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 60000, // Reduce from 30s to 60s
  });
};

export const useAdminLeaderboard = () => {
  return useQuery({
    queryKey: ['admin-leaderboard-entries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leaderboard_entries')
        .select('*')
        .order('profit', { ascending: false });

      if (error) throw error;
      return (data || []).map((entry: any) => ({
        ...entry,
        regular_trades: entry.trades_count ?? 0,
        copy_trades: entry.copy_trades_count ?? 0,
      })) as LeaderboardEntry[];
    },
  });
};

export const useAddLeaderboardEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entry: Omit<LeaderboardEntry, 'id' | 'created_at' | 'updated_at'>) => {
      const { error } = await supabase
        .from('leaderboard_entries')
        .insert([entry as any]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leaderboard-entries'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
};

export const useUpdateLeaderboardEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, copy_trades, ...updates }: Partial<LeaderboardEntry> & { id: string }) => {
      const dbUpdates: any = { ...updates, updated_at: new Date().toISOString() };
      if (copy_trades !== undefined) {
        dbUpdates.copy_trades_count = copy_trades;
      }
      delete dbUpdates.regular_trades;
      const { error } = await supabase
        .from('leaderboard_entries')
        .update(dbUpdates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leaderboard-entries'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
};

export const useDeleteLeaderboardEntry = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('leaderboard_entries')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leaderboard-entries'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
    },
  });
};
