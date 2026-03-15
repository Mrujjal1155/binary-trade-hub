import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface CopyTradingPlan {
  id: string;
  trader_name: string;
  trader_id: string;
  profile_image_url: string | null;
  country_code: string;
  duration_seconds: number;
  min_investment: number;
  max_investment: number;
  profit_type: 'fixed' | 'random';
  fixed_profit_percentage: number;
  random_profit_min: number;
  random_profit_max: number;
  allow_loss: boolean;
  loss_percentage_max: number;
  risk_level: 'low' | 'medium' | 'high';
  is_active: boolean;
  followers_count: number;
  pnl_7d: number;
  roi_percentage: number;
  aum: number;
  mdd_percentage: number;
  sharpe_ratio: number;
  performance_data: number[];
  allowed_durations: number[] | null;
  created_at: string;
  updated_at: string;
}

export interface CopyInvestment {
  id: string;
  user_id: string;
  plan_id: string;
  amount: number;
  is_demo: boolean;
  status: 'active' | 'completed' | 'cancelled';
  started_at: string;
  ends_at: string;
  profit: number | null;
  profit_percentage: number | null;
  admin_forced_result: 'win' | 'loss' | null;
  created_at: string;
  completed_at: string | null;
  plan?: CopyTradingPlan;
}

export const useCopyTrading = () => {
  const [plans, setPlans] = useState<CopyTradingPlan[]>([]);
  const [investments, setInvestments] = useState<CopyInvestment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('copy_trading_plans')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPlans((data as unknown as CopyTradingPlan[]) || []);
    } catch (error: any) {
      console.error('Error fetching plans:', error);
    }
  };

  const fetchInvestments = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('copy_investments')
        .select('*, plan:copy_trading_plans(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInvestments((data as unknown as CopyInvestment[]) || []);
    } catch (error: any) {
      console.error('Error fetching investments:', error);
    }
  };

  const createInvestment = async (
    planId: string, 
    amount: number, 
    isDemo: boolean
  ): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Error",
        description: "Please login to invest",
        variant: "destructive"
      });
      return false;
    }

    try {
      const plan = plans.find(p => p.id === planId);
      if (!plan) throw new Error('Plan not found');

      const endsAt = new Date();
      endsAt.setSeconds(endsAt.getSeconds() + plan.duration_seconds);

      const { error } = await supabase
        .from('copy_investments')
        .insert({
          user_id: user.id,
          plan_id: planId,
          amount,
          is_demo: isDemo,
          ends_at: endsAt.toISOString()
        });

      if (error) throw error;

      toast({
        title: "Investment Started",
        description: `Successfully started copying ${plan.trader_name}`,
      });

      await fetchInvestments();
      return true;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchPlans(), fetchInvestments()]);
      setIsLoading(false);
    };
    loadData();
  }, [user]);

  return {
    plans,
    investments,
    isLoading,
    fetchPlans,
    fetchInvestments,
    createInvestment
  };
};

// Admin hook
export const useAdminCopyTrading = () => {
  const [plans, setPlans] = useState<CopyTradingPlan[]>([]);
  const [investments, setInvestments] = useState<(CopyInvestment & { profile?: any })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchAllPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('copy_trading_plans')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPlans((data as unknown as CopyTradingPlan[]) || []);
    } catch (error: any) {
      console.error('Error fetching plans:', error);
    }
  };

  const fetchAllInvestments = async () => {
    try {
      const { data, error } = await supabase
        .from('copy_investments')
        .select('*, plan:copy_trading_plans(*)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Fetch profiles for each investment
      const investmentsWithProfiles = await Promise.all(
        ((data as unknown as CopyInvestment[]) || []).map(async (inv) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', inv.user_id)
            .single();
          return { ...inv, profile };
        })
      );
      
      setInvestments(investmentsWithProfiles);
    } catch (error: any) {
      console.error('Error fetching investments:', error);
    }
  };

  const createPlan = async (plan: Partial<CopyTradingPlan>): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('copy_trading_plans')
        .insert(plan as any);

      if (error) throw error;

      toast({
        title: "Plan Created",
        description: "Copy trading plan created successfully",
      });

      await fetchAllPlans();
      return true;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const updatePlan = async (id: string, updates: Partial<CopyTradingPlan>): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('copy_trading_plans')
        .update(updates as any)
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Plan Updated",
        description: "Copy trading plan updated successfully",
      });

      await fetchAllPlans();
      return true;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const deletePlan = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('copy_trading_plans')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Plan Deleted",
        description: "Copy trading plan deleted successfully",
      });

      await fetchAllPlans();
      return true;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  const forceInvestmentResult = async (
    investmentId: string, 
    result: 'win' | 'loss'
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('copy_investments')
        .update({ admin_forced_result: result })
        .eq('id', investmentId);

      if (error) throw error;

      toast({
        title: "Result Forced",
        description: `Investment will ${result}`,
      });

      await fetchAllInvestments();
      return true;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchAllPlans(), fetchAllInvestments()]);
      setIsLoading(false);
    };
    loadData();
  }, []);

  return {
    plans,
    investments,
    isLoading,
    fetchAllPlans,
    fetchAllInvestments,
    createPlan,
    updatePlan,
    deletePlan,
    forceInvestmentResult
  };
};
