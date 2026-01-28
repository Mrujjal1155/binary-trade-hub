import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface PaymentGatewaySettings {
  nowpaybd_enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_method: string;
}

export function usePaymentGatewaySettings() {
  return useQuery({
    queryKey: ['payment-gateway-settings'],
    queryFn: async (): Promise<PaymentGatewaySettings> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      if (error) throw error;

      const defaults: PaymentGatewaySettings = {
        nowpaybd_enabled: true,
        min_deposit: 10,
        max_deposit: 10000,
        default_method: 'nowpaybd',
      };

      if (!data?.value) return defaults;

      return {
        ...defaults,
        ...(data.value as Partial<PaymentGatewaySettings>),
      };
    },
  });
}
