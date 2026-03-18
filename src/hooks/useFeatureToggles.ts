import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface FeatureToggles {
  market: boolean;
  analytics: boolean;
  top: boolean;
  signals: boolean;
  deposit: boolean;
  withdrawal: boolean;
  transactions: boolean;
  trades: boolean;
  bonus_enabled: boolean;
  bonus_text: string;
  bonus_percentage: number;
  // Settings page features
  notifications_enabled: boolean;
  language_enabled: boolean;
  security_enabled: boolean;
  help_center_enabled: boolean;
  terms_enabled: boolean;
  privacy_enabled: boolean;
  // Tournament & Copy Trading
  tournaments_enabled: boolean;
  copy_trading_enabled: boolean;
  // KYC
  kyc_enabled: boolean;
}

const defaultToggles: FeatureToggles = {
  market: true,
  analytics: true,
  top: true,
  signals: true,
  deposit: true,
  withdrawal: true,
  transactions: true,
  trades: true,
  bonus_enabled: true,
  bonus_text: "Get a 70% bonus on your first deposit!",
  bonus_percentage: 70,
  // Settings page features
  notifications_enabled: true,
  language_enabled: true,
  security_enabled: true,
  help_center_enabled: true,
  terms_enabled: true,
  privacy_enabled: true,
  // Tournament & Copy Trading
  tournaments_enabled: true,
  copy_trading_enabled: true,
  // KYC
  kyc_enabled: true,
};

export const useFeatureToggles = () => {
  return useQuery({
    queryKey: ['feature-toggles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'feature_toggles')
        .maybeSingle();

      if (error) {
        console.error('Error fetching feature toggles:', error);
        return defaultToggles;
      }

      if (!data) return defaultToggles;

      return { ...defaultToggles, ...(data.value as object) } as FeatureToggles;
    },
    staleTime: 1000 * 60, // 1 minute
  });
};

export const useLeaderboardSettings = () => {
  return useQuery({
    queryKey: ['leaderboard-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'leaderboard_settings')
        .maybeSingle();

      if (error) {
        console.error('Error fetching leaderboard settings:', error);
        return { is_pro_only: false, ranking_period: 'weekly', min_trades: 10 };
      }

      if (!data) return { is_pro_only: false, ranking_period: 'weekly', min_trades: 10 };

      return data.value as { is_pro_only: boolean; ranking_period: string; min_trades: number };
    },
    staleTime: 1000 * 60, // 1 minute
  });
};

export const useSignals = () => {
  return useQuery({
    queryKey: ['signals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching signals:', error);
        return [];
      }

      return data || [];
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
};
