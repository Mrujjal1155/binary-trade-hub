import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface AccountLevel {
  name: string;
  min_balance: number;
  bonus_percentage: number;
  description: string;
  benefits: string[];
  icon: string;
  color: string;
}

export const useAccountLevels = () => {
  return useQuery({
    queryKey: ['account-levels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'account_levels')
        .maybeSingle();

      if (error) throw error;
      const val = data?.value as any;
      return (val?.levels || []) as AccountLevel[];
    },
    staleTime: 1000 * 60 * 10, // 10 minutes - account levels rarely change
  });
};

export const useCurrentAccountLevel = () => {
  const { wallet } = useAuth();
  const { data: levels, isLoading } = useAccountLevels();

  const realBalance = wallet?.real_balance || 0;

  let currentLevel: AccountLevel | null = null;
  let nextLevel: AccountLevel | null = null;

  if (levels && levels.length > 0) {
    // Sort by min_balance descending to find highest qualifying level
    const sorted = [...levels].sort((a, b) => b.min_balance - a.min_balance);
    currentLevel = sorted.find(l => realBalance >= l.min_balance) || levels[0];
    
    // Find next level
    const sortedAsc = [...levels].sort((a, b) => a.min_balance - b.min_balance);
    const currentIndex = sortedAsc.findIndex(l => l.name === currentLevel?.name);
    nextLevel = currentIndex < sortedAsc.length - 1 ? sortedAsc[currentIndex + 1] : null;
  }

  return { currentLevel, nextLevel, levels, isLoading, realBalance };
};
