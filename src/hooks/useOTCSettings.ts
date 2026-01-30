import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { VolatilityLevel } from './useOTCPriceEngine';

export type MarketSpeed = 'slow' | 'normal' | 'fast';

export interface MarketSpeedConfig {
  tickInterval: number; // ms between price ticks
  volatility: number; // percentage volatility per tick
  description: string;
}

export const MARKET_SPEED_CONFIGS: Record<MarketSpeed, MarketSpeedConfig> = {
  slow: {
    tickInterval: 700,
    volatility: 0.05,
    description: 'Calm, smooth movement',
  },
  normal: {
    tickInterval: 500,
    volatility: 0.15,
    description: 'Default realistic trading',
  },
  fast: {
    tickInterval: 300,
    volatility: 0.30,
    description: 'High activity trading',
  },
};

export interface OTCSettings {
  is_enabled: boolean;
  volatility_level: VolatilityLevel;
  max_candle_movement: number;
  default_payout: number;
  market_speed: MarketSpeed;
}

const DEFAULT_OTC_SETTINGS: OTCSettings = {
  is_enabled: true,
  volatility_level: 'medium',
  max_candle_movement: 0.15,
  default_payout: 85,
  market_speed: 'normal',
};

export function useOTCSettings() {
  return useQuery({
    queryKey: ['otc-settings'],
    queryFn: async (): Promise<OTCSettings> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'otc_settings')
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, return defaults
          return DEFAULT_OTC_SETTINGS;
        }
        throw error;
      }

      const value = data?.value as Record<string, unknown>;
      return {
        is_enabled: value?.is_enabled as boolean ?? DEFAULT_OTC_SETTINGS.is_enabled,
        volatility_level: (value?.volatility_level as VolatilityLevel) ?? DEFAULT_OTC_SETTINGS.volatility_level,
        max_candle_movement: (value?.max_candle_movement as number) ?? DEFAULT_OTC_SETTINGS.max_candle_movement,
        default_payout: (value?.default_payout as number) ?? DEFAULT_OTC_SETTINGS.default_payout,
        market_speed: (value?.market_speed as MarketSpeed) ?? DEFAULT_OTC_SETTINGS.market_speed,
      };
    },
    staleTime: 30000,
  });
}

export function useUpdateOTCSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<OTCSettings>) => {
      // First get current settings
      const { data: current } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'otc_settings')
        .single();

      const currentValue = current?.value as Record<string, unknown> || DEFAULT_OTC_SETTINGS;
      
      const newValue = {
        ...currentValue,
        ...settings,
      };

      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          key: 'otc_settings',
          value: newValue,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });

      if (error) throw error;
      return newValue;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['otc-settings'] });
      toast.success('OTC settings updated');
    },
    onError: (error) => {
      toast.error('Failed to update OTC settings');
      console.error(error);
    },
  });
}
