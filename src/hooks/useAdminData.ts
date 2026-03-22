import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Types
export interface AdminUser {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  is_blocked: boolean | null;
  kyc_status: 'none' | 'pending' | 'verified' | 'rejected' | null;
  country_code: string | null;
  created_at: string | null;
  email_verified: boolean | null;
  phone_number: string | null;
  phone_verified: boolean | null;
  two_fa_enabled: boolean | null;
  wallet?: {
    demo_balance: number | null;
    real_balance: number | null;
  };
}

export interface AdminTransaction {
  id: string;
  user_id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | null;
  wallet_address: string | null;
  network: string | null;
  admin_note: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string | null;
  payment_method: string | null;
  external_transaction_id: string | null;
  user?: {
    email: string | null;
    full_name: string | null;
  };
}

export interface AdminTrade {
  id: string;
  user_id: string;
  market_id: string;
  market_symbol: string;
  amount: number;
  direction: 'call' | 'put';
  entry_price: number;
  exit_price: number | null;
  expiry_time: number;
  status: 'open' | 'won' | 'lost' | 'refund' | null;
  profit: number | null;
  is_demo: boolean | null;
  created_at: string | null;
  closed_at: string | null;
  user?: {
    email: string | null;
    full_name: string | null;
  };
}

export interface AdminMarket {
  id: string;
  symbol: string;
  name: string;
  type: 'forex' | 'crypto' | 'otc';
  current_price: number | null;
  change_24h: number | null;
  profit_percentage: number | null;
  is_active: boolean | null;
  icon: string | null;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalTrades: number;
  openTrades: number;
  totalDeposits: number;
  pendingDeposits: number;
  totalWithdrawals: number;
  pendingWithdrawals: number;
  totalVolume: number;
  todayVolume: number;
}

// Fetch admin stats
export function useAdminStats() {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn: async (): Promise<AdminStats> => {
      // Fetch users count
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: blockedUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_blocked', true);

      // Fetch trades
      const { count: totalTrades } = await supabase
        .from('trades')
        .select('*', { count: 'exact', head: true });

      const { count: openTrades } = await supabase
        .from('trades')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open');

      // Fetch transactions
      const { count: pendingDeposits } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('type', 'deposit')
        .eq('status', 'pending');

      const { count: pendingWithdrawals } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .eq('type', 'withdrawal')
        .eq('status', 'pending');

      const { data: depositData } = await supabase
        .from('transactions')
        .select('amount')
        .eq('type', 'deposit')
        .eq('status', 'approved');

      const { data: withdrawalData } = await supabase
        .from('transactions')
        .select('amount')
        .eq('type', 'withdrawal')
        .eq('status', 'approved');

      // Calculate volumes
      const { data: allTrades } = await supabase
        .from('trades')
        .select('amount, created_at');

      const totalVolume = allTrades?.reduce((sum, t) => sum + t.amount, 0) || 0;
      const today = new Date().toISOString().split('T')[0];
      const todayVolume = allTrades
        ?.filter(t => t.created_at?.startsWith(today))
        .reduce((sum, t) => sum + t.amount, 0) || 0;

      return {
        totalUsers: totalUsers || 0,
        activeUsers: (totalUsers || 0) - (blockedUsers || 0),
        blockedUsers: blockedUsers || 0,
        totalTrades: totalTrades || 0,
        openTrades: openTrades || 0,
        totalDeposits: depositData?.reduce((sum, d) => sum + d.amount, 0) || 0,
        pendingDeposits: pendingDeposits || 0,
        totalWithdrawals: withdrawalData?.reduce((sum, w) => sum + w.amount, 0) || 0,
        pendingWithdrawals: pendingWithdrawals || 0,
        totalVolume,
        todayVolume,
      };
    },
  });
}

// Fetch all users with wallets
export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async (): Promise<AdminUser[]> => {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch wallets for all users
      const userIds = profiles?.map(p => p.id) || [];
      const { data: wallets } = await supabase
        .from('wallets')
        .select('*')
        .in('user_id', userIds);

      return profiles?.map(profile => ({
        ...profile,
        wallet: wallets?.find(w => w.user_id === profile.id),
      })) || [];
    },
  });
}

// Block/unblock user
export function useToggleUserBlock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, isBlocked }: { userId: string; isBlocked: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_blocked: isBlocked })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User status updated');
    },
    onError: (error) => {
      toast.error('Failed to update user status');
      console.error(error);
    },
  });
}

// Update user wallet balance
export function useUpdateUserBalance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      userId, 
      demoBalance, 
      realBalance 
    }: { 
      userId: string; 
      demoBalance?: number; 
      realBalance?: number;
    }) => {
      const updates: { demo_balance?: number; real_balance?: number } = {};
      if (demoBalance !== undefined) updates.demo_balance = demoBalance;
      if (realBalance !== undefined) updates.real_balance = realBalance;

      const { error } = await supabase
        .from('wallets')
        .update(updates)
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Balance updated');
    },
    onError: (error) => {
      toast.error('Failed to update balance');
      console.error(error);
    },
  });
}

// Fetch transactions (deposits or withdrawals)
export function useAdminTransactions(type: 'deposit' | 'withdrawal') {
  return useQuery({
    queryKey: ['admin-transactions', type],
    queryFn: async (): Promise<AdminTransaction[]> => {
      const { data: transactions, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('type', type)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch user details
      const userIds = [...new Set(transactions?.map(t => t.user_id) || [])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds);

      return transactions?.map(tx => ({
        ...tx,
        user: profiles?.find(p => p.id === tx.user_id),
      })) || [];
    },
  });
}

// Process transaction (approve/reject)
export function useProcessTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      transactionId, 
      status, 
      adminNote,
      userId,
      amount,
      type
    }: { 
      transactionId: string; 
      status: 'approved' | 'rejected';
      adminNote?: string;
      userId: string;
      amount: number;
      type: 'deposit' | 'withdrawal';
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // CRITICAL: Only update if still pending to prevent double-processing
      const { data: txData, error: txError } = await supabase
        .from('transactions')
        .update({
          status,
          admin_note: adminNote,
          processed_by: user?.id,
          processed_at: new Date().toISOString(),
        })
        .eq('id', transactionId)
        .eq('status', 'pending')
        .select('id');

      if (txError) throw txError;
      
      // If no rows were updated, transaction was already processed
      if (!txData || txData.length === 0) {
        throw new Error('Transaction already processed');
      }

      // Handle wallet balance updates
      // Withdrawal: balance already deducted at submission time
      // So on approval: do nothing (already deducted)
      // On rejection: refund the amount back
      if (status === 'approved' && type === 'deposit') {
        // For deposits: add balance on approval
        const { error: walletError } = await supabase.rpc('increment_wallet_balance', {
          p_user_id: userId,
          p_column: 'real_balance',
          p_amount: amount,
        });
        if (walletError) throw walletError;
      } else if (status === 'rejected' && type === 'withdrawal') {
        // For withdrawals: refund balance on rejection (was deducted at submission)
        const { error: walletError } = await supabase.rpc('increment_wallet_balance', {
          p_user_id: userId,
          p_column: 'real_balance',
          p_amount: amount,
        });
        if (walletError) throw walletError;
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(`Transaction ${variables.status}`);
    },
    onError: (error) => {
      toast.error('Failed to process transaction');
      console.error(error);
    },
  });
}

// Fetch all trades
export function useAdminTrades() {
  return useQuery({
    queryKey: ['admin-trades'],
    queryFn: async (): Promise<AdminTrade[]> => {
      const { data: trades, error } = await supabase
        .from('trades')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch user details
      const userIds = [...new Set(trades?.map(t => t.user_id) || [])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .in('id', userIds);

      return trades?.map(trade => ({
        ...trade,
        user: profiles?.find(p => p.id === trade.user_id),
      })) || [];
    },
  });
}

// Fetch all markets
export function useAdminMarkets() {
  return useQuery({
    queryKey: ['admin-markets'],
    queryFn: async (): Promise<AdminMarket[]> => {
      const { data, error } = await supabase
        .from('markets')
        .select('*')
        .order('type', { ascending: true })
        .order('symbol', { ascending: true });

      if (error) throw error;
      return data || [];
    },
  });
}

// Toggle market active status
export function useToggleMarket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ marketId, isActive }: { marketId: string; isActive: boolean }) => {
      const { error } = await supabase
        .from('markets')
        .update({ is_active: isActive })
        .eq('id', marketId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-markets'] });
      toast.success('Market status updated');
    },
    onError: (error) => {
      toast.error('Failed to update market');
      console.error(error);
    },
  });
}

// Create/Update market
export function useSaveMarket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (market: Partial<AdminMarket> & { symbol: string; name: string; type: 'forex' | 'crypto' | 'otc' }) => {
      if (market.id) {
        const { error } = await supabase
          .from('markets')
          .update({
            symbol: market.symbol,
            name: market.name,
            type: market.type,
            current_price: market.current_price,
            profit_percentage: market.profit_percentage,
            is_active: market.is_active,
          })
          .eq('id', market.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('markets')
          .insert({
            symbol: market.symbol,
            name: market.name,
            type: market.type,
            current_price: market.current_price || 0,
            profit_percentage: market.profit_percentage || 85,
            is_active: market.is_active ?? true,
          });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-markets'] });
      toast.success('Market saved');
    },
    onError: (error) => {
      toast.error('Failed to save market');
      console.error(error);
    },
  });
}

// Delete market
export function useDeleteMarket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (marketId: string) => {
      const { error } = await supabase
        .from('markets')
        .delete()
        .eq('id', marketId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-markets'] });
      toast.success('Market deleted');
    },
    onError: (error) => {
      toast.error('Failed to delete market');
      console.error(error);
    },
  });
}
