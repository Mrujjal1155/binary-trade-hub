import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface CopySignalPlan {
  id: string;
  name: string;
  duration_days: number;
  price: number;
  is_active: boolean;
}

export interface CopySignalSubscription {
  id: string;
  user_id: string;
  plan_id: string;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
}

export interface CopySignal {
  id: string;
  plan_id: string;
  trader_name: string;
  signal_time: string;
  expire_minutes: number;
  expected_result: string;
  expected_profit_min: number;
  expected_profit_max: number;
  description: string | null;
  is_active: boolean;
  created_at: string;
  profile_image_url?: string | null;
}

export const useCopySignals = () => {
  const { user, refreshWallet } = useAuth();
  const [plans, setPlans] = useState<CopySignalPlan[]>([]);
  const [subscription, setSubscription] = useState<CopySignalSubscription | null>(null);
  const [signals, setSignals] = useState<CopySignal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isSubscribed = subscription && new Date(subscription.expires_at) > new Date();

  const fetchPlans = async () => {
    const { data } = await supabase
      .from('copy_signal_plans')
      .select('*')
      .eq('is_active', true);
    setPlans((data as unknown as CopySignalPlan[]) || []);
  };

  const fetchSubscription = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('copy_signal_subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('expires_at', { ascending: false })
      .limit(1);
    const subs = (data as unknown as CopySignalSubscription[]) || [];
    const active = subs.find(s => new Date(s.expires_at) > new Date());
    setSubscription(active || null);
  };

  const fetchSignals = async () => {
    if (!user) return;
    // Only fetch today's signals (auto-reset daily)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const { data } = await supabase
      .from('copy_signals')
      .select('*')
      .eq('is_active', true)
      .gte('signal_time', todayStart.toISOString())
      .order('signal_time', { ascending: true })
      .limit(50);
    const rawSignals = (data as unknown as CopySignal[]) || [];
    
    // Fetch profile images from copy_trading_plans for each unique plan_id
    const planIds = [...new Set(rawSignals.map(s => s.plan_id))];
    if (planIds.length > 0) {
      const { data: planData } = await supabase
        .from('copy_trading_plans')
        .select('id, profile_image_url')
        .in('id', planIds);
      const planMap = new Map((planData || []).map((p: any) => [p.id, p.profile_image_url]));
      rawSignals.forEach(s => {
        s.profile_image_url = planMap.get(s.plan_id) || null;
      });
    }
    setSignals(rawSignals);
  };

  const subscribe = async (planId: string) => {
    if (!user) return false;
    try {
      const { error } = await supabase.rpc('subscribe_copy_signals', {
        p_user_id: user.id,
        p_plan_id: planId,
      });
      if (error) throw error;
      toast.success('Subscription activated!');
      await Promise.all([fetchSubscription(), refreshWallet()]);
      return true;
    } catch (e: any) {
      toast.error(e.message);
      return false;
    }
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await Promise.all([fetchPlans(), fetchSubscription(), fetchSignals()]);
      setIsLoading(false);
    };
    load();
  }, [user]);

  return { plans, subscription, isSubscribed, signals, isLoading, subscribe, fetchSignals };
};

// Admin hook
export const useAdminCopySignals = () => {
  const [plans, setPlans] = useState<CopySignalPlan[]>([]);
  const [signals, setSignals] = useState<CopySignal[]>([]);
  const [tradingPlans, setTradingPlans] = useState<{ id: string; trader_name: string; trader_id: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlans = async () => {
    const { data } = await supabase
      .from('copy_signal_plans')
      .select('*')
      .order('created_at', { ascending: false });
    setPlans((data as unknown as CopySignalPlan[]) || []);
  };

  const fetchSignals = async () => {
    const { data } = await supabase
      .from('copy_signals')
      .select('*')
      .order('created_at', { ascending: false });
    setSignals((data as unknown as CopySignal[]) || []);
  };

  const fetchTradingPlans = async () => {
    const { data } = await supabase
      .from('copy_trading_plans')
      .select('id, trader_name, trader_id')
      .eq('is_active', true);
    setTradingPlans((data as unknown as { id: string; trader_name: string; trader_id: string }[]) || []);
  };

  const createSignal = async (signal: Partial<CopySignal>) => {
    const { error } = await supabase.from('copy_signals').insert(signal as any);
    if (error) { toast.error(error.message); return false; }
    toast.success('Signal created');
    await fetchSignals();
    return true;
  };

  const deleteSignal = async (id: string) => {
    const { error } = await supabase.from('copy_signals').delete().eq('id', id);
    if (error) { toast.error(error.message); return false; }
    toast.success('Signal deleted');
    await fetchSignals();
    return true;
  };

  const createPlan = async (plan: Partial<CopySignalPlan>) => {
    const { error } = await supabase.from('copy_signal_plans').insert(plan as any);
    if (error) { toast.error(error.message); return false; }
    toast.success('Plan created');
    await fetchPlans();
    return true;
  };

  const deletePlan = async (id: string) => {
    const { error } = await supabase.from('copy_signal_plans').delete().eq('id', id);
    if (error) { toast.error(error.message); return false; }
    toast.success('Plan deleted');
    await fetchPlans();
    return true;
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await Promise.all([fetchPlans(), fetchSignals(), fetchTradingPlans()]);
      setIsLoading(false);
    };
    load();
  }, []);

  return { plans, signals, tradingPlans, isLoading, createSignal, deleteSignal, createPlan, deletePlan };
};
