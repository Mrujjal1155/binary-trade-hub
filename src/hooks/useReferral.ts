import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface ReferralLevel {
  level: number;
  percentage: number;
}

interface ReferralSettings {
  commission_type: 'deposit' | 'trade' | 'copy_trade';
  is_enabled: boolean;
  levels: ReferralLevel[];
}

interface ReferralWallet {
  balance: number;
  total_deposit_commission: number;
  total_trade_commission: number;
  total_copy_trade_commission: number;
}

interface ReferralCommission {
  id: string;
  from_user_id: string;
  commission_type: string;
  level: number;
  reference_amount: number;
  commission_percentage: number;
  commission_amount: number;
  created_at: string;
  from_user_name?: string;
  from_user_email?: string;
}

interface ReferredUser {
  id: string;
  referred_id: string;
  created_at: string;
  email?: string;
  full_name?: string;
}

export function useReferral() {
  const { user } = useAuth();
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralWallet, setReferralWallet] = useState<ReferralWallet | null>(null);
  const [commissions, setCommissions] = useState<ReferralCommission[]>([]);
  const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
  const [settings, setSettings] = useState<ReferralSettings[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch or create referral code
  const fetchReferralCode = useCallback(async () => {
    if (!user) return;

    try {
      // First try to get existing code
      const { data: existing } = await supabase
        .from('referral_codes')
        .select('code')
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        setReferralCode(existing.code);
        return existing.code;
      }

      // Create new code using database function
      const { data: newCode, error } = await supabase
        .rpc('create_referral_code_for_user', { p_user_id: user.id });

      if (error) throw error;
      setReferralCode(newCode);
      return newCode;
    } catch (error) {
      console.error('Error fetching referral code:', error);
      return null;
    }
  }, [user]);

  // Fetch referral wallet
  const fetchReferralWallet = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('referral_wallets')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setReferralWallet({
          balance: Number(data.balance),
          total_deposit_commission: Number(data.total_deposit_commission),
          total_trade_commission: Number(data.total_trade_commission),
          total_copy_trade_commission: Number((data as any).total_copy_trade_commission || 0),
        });
      }
    } catch (error) {
      console.error('Error fetching referral wallet:', error);
    }
  }, [user]);

  // Fetch commission history
  const fetchCommissions = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('referral_commissions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setCommissions(data || []);
    } catch (error) {
      console.error('Error fetching commissions:', error);
    }
  }, [user]);

  // Fetch referred users
  const fetchReferredUsers = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('referral_relationships')
        .select('id, referred_id, created_at')
        .eq('referrer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReferredUsers(data || []);
    } catch (error) {
      console.error('Error fetching referred users:', error);
    }
  }, [user]);

  // Fetch settings (for display)
  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('referral_settings')
        .select('*');

      if (error) throw error;
      
      const formattedSettings = (data || []).map(s => ({
        commission_type: s.commission_type as 'deposit' | 'trade' | 'copy_trade',
        is_enabled: s.is_enabled,
        levels: Array.isArray(s.levels) ? s.levels : JSON.parse(s.levels as string),
      }));
      
      setSettings(formattedSettings);
    } catch (error) {
      console.error('Error fetching referral settings:', error);
    }
  }, []);

  // Transfer balance to main wallet
  const transferToWallet = useCallback(async (amount: number) => {
    if (!user) return false;

    try {
      const { data, error } = await supabase
        .rpc('transfer_referral_to_wallet', { 
          p_user_id: user.id, 
          p_amount: amount 
        });

      if (error) throw error;

      if (data) {
        toast.success(`$${amount.toFixed(2)} transferred to main wallet!`);
        await fetchReferralWallet();
        return true;
      } else {
        toast.error('Insufficient balance');
        return false;
      }
    } catch (error) {
      console.error('Error transferring balance:', error);
      toast.error('Transfer failed');
      return false;
    }
  }, [user, fetchReferralWallet]);

  // Initial fetch
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchReferralCode(),
        fetchReferralWallet(),
        fetchCommissions(),
        fetchReferredUsers(),
        fetchSettings(),
      ]);
      setIsLoading(false);
    };

    if (user) {
      loadData();
    }
  }, [user, fetchReferralCode, fetchReferralWallet, fetchCommissions, fetchReferredUsers, fetchSettings]);

  const getReferralLink = useCallback(() => {
    if (!referralCode) return '';
    return `${window.location.origin}/signup?ref=${referralCode}`;
  }, [referralCode]);

  return {
    referralCode,
    referralWallet,
    commissions,
    referredUsers,
    settings,
    isLoading,
    transferToWallet,
    getReferralLink,
    refreshData: async () => {
      await Promise.all([
        fetchReferralWallet(),
        fetchCommissions(),
        fetchReferredUsers(),
      ]);
    },
  };
}

// Admin hook for managing referral settings
export function useAdminReferral() {
  const [settings, setSettings] = useState<ReferralSettings[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [allCommissions, setAllCommissions] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    totalDepositCommission: 0,
    totalTradeCommission: 0,
    totalCopyTradeCommission: 0,
  });

  // Fetch settings
  const fetchSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('referral_settings')
        .select('*');

      if (error) throw error;
      
      const formattedSettings = (data || []).map(s => ({
        commission_type: s.commission_type as 'deposit' | 'trade' | 'copy_trade',
        is_enabled: s.is_enabled,
        levels: Array.isArray(s.levels) ? s.levels : JSON.parse(s.levels as string),
      }));
      
      setSettings(formattedSettings);
    } catch (error) {
      console.error('Error fetching referral settings:', error);
    }
  }, []);

  // Fetch all commissions (admin view)
  const fetchAllCommissions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('referral_commissions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setAllCommissions(data || []);
    } catch (error) {
      console.error('Error fetching all commissions:', error);
    }
  }, []);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    try {
      // Total referrals
      const { count: referralCount } = await supabase
        .from('referral_relationships')
        .select('*', { count: 'exact', head: true });

      // Total commissions by type
      const { data: wallets } = await supabase
        .from('referral_wallets')
        .select('total_deposit_commission, total_trade_commission');

      let totalDeposit = 0;
      let totalTrade = 0;
      let totalCopyTrade = 0;
      
      wallets?.forEach((w: any) => {
        totalDeposit += Number(w.total_deposit_commission) || 0;
        totalTrade += Number(w.total_trade_commission) || 0;
        totalCopyTrade += Number(w.total_copy_trade_commission) || 0;
      });

      setStats({
        totalReferrals: referralCount || 0,
        totalDepositCommission: totalDeposit,
        totalTradeCommission: totalTrade,
        totalCopyTradeCommission: totalCopyTrade,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, []);

  // Update settings
  const updateSettings = useCallback(async (
    commissionType: 'deposit' | 'trade' | 'copy_trade',
    isEnabled: boolean,
    levels: ReferralLevel[]
  ) => {
    try {
      const { error } = await supabase
        .from('referral_settings')
        .update({ 
          is_enabled: isEnabled, 
          levels: JSON.parse(JSON.stringify(levels)),
          updated_at: new Date().toISOString(),
        })
        .eq('commission_type', commissionType);

      if (error) throw error;
      
      toast.success(`${commissionType === 'deposit' ? 'Deposit' : 'Trade'} commission settings updated!`);
      await fetchSettings();
      return true;
    } catch (error) {
      console.error('Error updating settings:', error);
      toast.error('Failed to update settings');
      return false;
    }
  }, [fetchSettings]);

  // Initial fetch
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchSettings(),
        fetchAllCommissions(),
        fetchStats(),
      ]);
      setIsLoading(false);
    };

    loadData();
  }, [fetchSettings, fetchAllCommissions, fetchStats]);

  return {
    settings,
    allCommissions,
    stats,
    isLoading,
    updateSettings,
    refreshData: async () => {
      await Promise.all([
        fetchSettings(),
        fetchAllCommissions(),
        fetchStats(),
      ]);
    },
  };
}
