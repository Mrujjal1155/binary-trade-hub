import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface Tournament {
  id: string;
  name: string;
  description: string | null;
  entry_fee: number;
  is_free: boolean;
  max_participants: number | null;
  prize_pool: number;
  start_time: string;
  end_time: string;
  registration_deadline: string | null;
  initial_balance: number;
  allowed_assets: string[];
  fixed_payout_percentage: number;
  min_trades_required: number;
  allowed_expiry_times: number[];
  status: 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled';
  is_visible: boolean;
  show_leaderboard: boolean;
  hide_usernames: boolean;
  created_at: string;
  updated_at: string;
  participant_count?: number;
}

export interface TournamentParticipant {
  id: string;
  tournament_id: string;
  user_id: string;
  tournament_balance: number;
  initial_balance: number;
  total_trades: number;
  winning_trades: number;
  losing_trades: number;
  total_profit: number;
  current_rank: number | null;
  final_rank: number | null;
  prize_won: number;
  prize_credited: boolean;
  is_disqualified: boolean;
  joined_at: string;
  last_trade_at: string | null;
  user_profile?: {
    full_name: string | null;
    email: string | null;
  };
}

export interface TournamentPrize {
  id: string;
  tournament_id: string;
  rank_from: number;
  rank_to: number;
  prize_amount: number;
  prize_type: string;
}

export function useTournaments(status?: 'draft' | 'upcoming' | 'active' | 'finished' | 'cancelled') {
  return useQuery({
    queryKey: ['tournaments', status],
    queryFn: async () => {
      let query = supabase
        .from('tournaments')
        .select('*')
        .order('start_time', { ascending: true });
      
      if (status) {
        query = query.eq('status', status);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      // Get participant counts
      const tournamentsWithCounts = await Promise.all(
        (data || []).map(async (tournament) => {
          const { count } = await supabase
            .from('tournament_participants')
            .select('*', { count: 'exact', head: true })
            .eq('tournament_id', tournament.id);
          
          return {
            ...tournament,
            participant_count: count || 0,
          };
        })
      );
      
      return tournamentsWithCounts as Tournament[];
    },
  });
}

export function useTournament(id: string | undefined) {
  return useQuery({
    queryKey: ['tournament', id],
    queryFn: async () => {
      if (!id) throw new Error('Tournament ID required');
      
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      
      // Get participant count
      const { count } = await supabase
        .from('tournament_participants')
        .select('*', { count: 'exact', head: true })
        .eq('tournament_id', id);
      
      return {
        ...data,
        participant_count: count || 0,
      } as Tournament;
    },
    enabled: !!id,
  });
}

export function useTournamentPrizes(tournamentId: string | undefined) {
  return useQuery({
    queryKey: ['tournament-prizes', tournamentId],
    queryFn: async () => {
      if (!tournamentId) return [];
      
      const { data, error } = await supabase
        .from('tournament_prizes')
        .select('*')
        .eq('tournament_id', tournamentId)
        .order('rank_from', { ascending: true });
      
      if (error) throw error;
      return data as TournamentPrize[];
    },
    enabled: !!tournamentId,
  });
}

export function useTournamentParticipants(tournamentId: string | undefined) {
  return useQuery({
    queryKey: ['tournament-participants', tournamentId],
    queryFn: async () => {
      if (!tournamentId) return [];
      
      // Get participants
      const { data: participants, error } = await supabase
        .from('tournament_participants')
        .select('*')
        .eq('tournament_id', tournamentId)
        .eq('is_disqualified', false)
        .order('total_profit', { ascending: false });
      
      if (error) throw error;
      
      // Get user profiles separately
      const userIds = participants?.map(p => p.user_id) || [];
      let profiles: Record<string, { full_name: string | null; email: string | null }> = {};
      
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);
        
        profilesData?.forEach(p => {
          profiles[p.id] = { full_name: p.full_name, email: p.email };
        });
      }
      
      // Merge profiles with participants
      const participantsWithProfiles = participants?.map(p => ({
        ...p,
        user_profile: profiles[p.user_id] || { full_name: null, email: null },
      })) || [];
      
      return participantsWithProfiles as TournamentParticipant[];
    },
    enabled: !!tournamentId,
    refetchInterval: 5000, // Auto-refresh leaderboard every 5 seconds
  });
}

export function useMyParticipation(tournamentId: string | undefined) {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['my-tournament-participation', tournamentId, user?.id],
    queryFn: async () => {
      if (!tournamentId || !user?.id) return null;
      
      const { data, error } = await supabase
        .from('tournament_participants')
        .select('*')
        .eq('tournament_id', tournamentId)
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data as TournamentParticipant | null;
    },
    enabled: !!tournamentId && !!user?.id,
  });
}

export function useJoinTournament() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (tournamentId: string) => {
      if (!user?.id) throw new Error('Must be logged in');
      
      const { data, error } = await supabase.rpc('join_tournament', {
        p_tournament_id: tournamentId,
        p_user_id: user.id,
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: (_, tournamentId) => {
      toast.success('Successfully joined the tournament!');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['my-tournament-participation', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to join tournament');
    },
  });
}

export function useRebuyTournament() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (tournamentId: string) => {
      if (!user?.id) throw new Error('Must be logged in');
      
      const { error } = await supabase.rpc('rebuy_tournament' as any, {
        p_tournament_id: tournamentId,
        p_user_id: user.id,
      });
      
      if (error) throw error;
    },
    onSuccess: (_, tournamentId) => {
      toast.success('Re-buy successful! Balance has been reset.');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['tournament-participants', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['my-tournament-participation', tournamentId] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to re-buy');
    },
  });
}

export function useMyTournaments() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['my-tournaments', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('tournament_participants')
        .select(`
          *,
          tournament:tournaments(*)
        `)
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
}

// Admin hooks
export function useAdminTournaments() {
  return useQuery({
    queryKey: ['admin-tournaments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tournaments')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      // Get participant counts for each tournament
      const tournamentsWithCounts = await Promise.all(
        (data || []).map(async (tournament) => {
          const { count } = await supabase
            .from('tournament_participants')
            .select('*', { count: 'exact', head: true })
            .eq('tournament_id', tournament.id);
          
          return {
            ...tournament,
            participant_count: count || 0,
          };
        })
      );
      
      return tournamentsWithCounts as Tournament[];
    },
  });
}

export function useCreateTournament() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (tournament: Omit<Partial<Tournament>, 'id' | 'is_free' | 'participant_count' | 'created_at' | 'updated_at'> & { start_time: string; end_time: string; name: string }) => {
      const { data, error } = await supabase
        .from('tournaments')
        .insert([tournament])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Tournament created successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-tournaments'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create tournament');
    },
  });
}

export function useUpdateTournament() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Omit<Tournament, 'participant_count'>> & { id: string }) => {
      const { participant_count: _, ...dbUpdates } = updates;
      const { data, error } = await supabase
        .from('tournaments')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success('Tournament updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-tournaments'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      queryClient.invalidateQueries({ queryKey: ['tournament', data.id] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update tournament');
    },
  });
}

export function useDeleteTournament() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('tournaments')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Tournament deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-tournaments'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete tournament');
    },
  });
}

export function useFinalizeTournament() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (tournamentId: string) => {
      const { error } = await supabase.rpc('finalize_tournament', {
        p_tournament_id: tournamentId,
      });
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Tournament finalized and prizes distributed');
      queryClient.invalidateQueries({ queryKey: ['admin-tournaments'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to finalize tournament');
    },
  });
}

export function useSaveTournamentPrizes() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ tournamentId, prizes }: { tournamentId: string; prizes: Omit<TournamentPrize, 'id' | 'tournament_id' | 'created_at'>[] }) => {
      // Delete existing prizes
      await supabase
        .from('tournament_prizes')
        .delete()
        .eq('tournament_id', tournamentId);
      
      // Insert new prizes
      if (prizes.length > 0) {
        const { error } = await supabase
          .from('tournament_prizes')
          .insert(prizes.map(p => ({ ...p, tournament_id: tournamentId })));
        
        if (error) throw error;
      }
    },
    onSuccess: (_, { tournamentId }) => {
      toast.success('Prize structure saved');
      queryClient.invalidateQueries({ queryKey: ['tournament-prizes', tournamentId] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to save prizes');
    },
  });
}
