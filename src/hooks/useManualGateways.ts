import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ManualGatewayUserField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  options?: string[];
  required?: boolean;
}

export interface ManualGateway {
  id: string;
  name: string;
  currency: string;
  exchange_rate: number;
  icon_url: string;
  min_deposit: number;
  max_deposit: number;
  fixed_charge: number;
  percent_charge: number;
  wallet_address: string;
  network: string;
  instruction: string;
  user_fields: ManualGatewayUserField[];
  is_enabled: boolean;
}

export function useManualGateways() {
  return useQuery({
    queryKey: ['manual-gateways'],
    queryFn: async (): Promise<ManualGateway[]> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'manual_gateways')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return [];

      const gateways = data.value as unknown as ManualGateway[];
      return Array.isArray(gateways) ? gateways.filter(g => g.is_enabled) : [];
    },
  });
}

export function useAllManualGateways() {
  return useQuery({
    queryKey: ['admin-manual-gateways'],
    queryFn: async (): Promise<ManualGateway[]> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'manual_gateways')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return [];

      const gateways = data.value as unknown as ManualGateway[];
      return Array.isArray(gateways) ? gateways : [];
    },
  });
}
