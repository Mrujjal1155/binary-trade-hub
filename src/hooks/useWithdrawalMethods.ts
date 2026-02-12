import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface WithdrawalUserField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  options?: string[]; // for select type
  required?: boolean;
}

export interface WithdrawalMethod {
  id: string;
  name: string;
  currency: string;
  icon_url: string;
  min_amount: number;
  max_amount: number;
  fixed_charge: number;
  percent_charge: number;
  instruction: string;
  user_fields: WithdrawalUserField[];
  is_enabled: boolean;
}

export function useWithdrawalMethods() {
  return useQuery({
    queryKey: ['withdrawal-methods'],
    queryFn: async (): Promise<WithdrawalMethod[]> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'withdrawal_methods')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return [];

      const methods = data.value as unknown as WithdrawalMethod[];
      return Array.isArray(methods) ? methods.filter(m => m.is_enabled) : [];
    },
  });
}

export function useAllWithdrawalMethods() {
  return useQuery({
    queryKey: ['admin-withdrawal-methods'],
    queryFn: async (): Promise<WithdrawalMethod[]> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'withdrawal_methods')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return [];

      const methods = data.value as unknown as WithdrawalMethod[];
      return Array.isArray(methods) ? methods : [];
    },
  });
}
