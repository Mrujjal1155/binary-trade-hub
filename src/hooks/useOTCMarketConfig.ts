import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type OTCMarketMode = 'RANGE' | 'TREND_UP' | 'TREND_DOWN' | 'VOLATILE' | 'SQUEEZE';

export interface OTCMarketConfig {
  symbol: string;
  mode: OTCMarketMode;
  base_volatility_percent: number;
  trend_strength_percent: number;
  bias_percent: number;
  spike_probability_percent: number;
  spike_strength_percent: number;
  updated_at?: string;
}

export const DEFAULT_CONFIG: Omit<OTCMarketConfig, 'symbol'> = {
  mode: 'RANGE',
  base_volatility_percent: 0.15,
  trend_strength_percent: 0,
  bias_percent: 0,
  spike_probability_percent: 5,
  spike_strength_percent: 0.3,
};

export const MODE_LABELS: Record<OTCMarketMode, { label: string; description: string; icon: string }> = {
  RANGE: { label: 'Range', description: 'Sideways movement within bounds', icon: '↔️' },
  TREND_UP: { label: 'Trend Up', description: 'Gradual upward movement', icon: '📈' },
  TREND_DOWN: { label: 'Trend Down', description: 'Gradual downward movement', icon: '📉' },
  VOLATILE: { label: 'Volatile', description: 'Large unpredictable swings', icon: '⚡' },
  SQUEEZE: { label: 'Squeeze', description: 'Very tight, low movement', icon: '🔒' },
};

export function useOTCMarketConfigs() {
  return useQuery({
    queryKey: ['otc-market-configs'],
    queryFn: async (): Promise<OTCMarketConfig[]> => {
      const { data, error } = await supabase
        .from('otc_market_config' as any)
        .select('*')
        .order('symbol');
      if (error) throw error;
      return (data || []) as unknown as OTCMarketConfig[];
    },
    staleTime: 15000,
  });
}

export function useUpsertOTCMarketConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (config: OTCMarketConfig) => {
      const { error } = await supabase
        .from('otc_market_config' as any)
        .upsert({
          symbol: config.symbol,
          mode: config.mode,
          base_volatility_percent: config.base_volatility_percent,
          trend_strength_percent: config.trend_strength_percent,
          bias_percent: config.bias_percent,
          spike_probability_percent: config.spike_probability_percent,
          spike_strength_percent: config.spike_strength_percent,
          updated_at: new Date().toISOString(),
        } as any, { onConflict: 'symbol' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['otc-market-configs'] });
      toast.success('Symbol config updated');
    },
    onError: (error) => {
      toast.error('Failed to update symbol config');
      console.error(error);
    },
  });
}

export function useDeleteOTCMarketConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (symbol: string) => {
      const { error } = await supabase
        .from('otc_market_config' as any)
        .delete()
        .eq('symbol', symbol);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['otc-market-configs'] });
      toast.success('Symbol config removed (using defaults)');
    },
    onError: (error) => {
      toast.error('Failed to remove config');
      console.error(error);
    },
  });
}
