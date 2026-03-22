import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface PaymentGatewaySettings {
  nowpaybd_enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_method: string;
  icon_url?: string;
}

export interface NagadGatewaySettings {
  enabled: boolean;
  environment: 'sandbox' | 'live';
  min_deposit: number;
  max_deposit: number;
  callback_url: string;
  redirect_url: string;
  nagad_public_key: string;
  icon_url?: string;
}

export interface NowPaymentsGatewaySettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_currency: string;
  icon_url?: string;
}

export interface BlinkPayGatewaySettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_currency: string;
  default_network: string;
  icon_url?: string;
}

export function usePaymentGatewaySettings() {
  return useQuery({
    queryKey: ['payment-gateway-settings'],
    queryFn: async (): Promise<PaymentGatewaySettings | null> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return null;

      const defaults: PaymentGatewaySettings = {
        nowpaybd_enabled: false,
        min_deposit: 10,
        max_deposit: 10000,
        default_method: 'nowpaybd',
      };

      return {
        ...defaults,
        ...(data.value as Partial<PaymentGatewaySettings>),
      };
    },
  });
}

export function useNagadGatewaySettings() {
  return useQuery({
    queryKey: ['nagad-gateway-settings'],
    queryFn: async (): Promise<NagadGatewaySettings | null> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'nagad_gateway')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return null;

      const defaults: NagadGatewaySettings = {
        enabled: false,
        environment: 'sandbox',
        min_deposit: 100,
        max_deposit: 50000,
        callback_url: '',
        redirect_url: '',
        nagad_public_key: '',
      };

      return {
        ...defaults,
        ...(data.value as Partial<NagadGatewaySettings>),
      };
    },
  });
}

export function useNowPaymentsGatewaySettings() {
  return useQuery({
    queryKey: ['nowpayments-gateway-settings'],
    queryFn: async (): Promise<NowPaymentsGatewaySettings | null> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'nowpayments_gateway')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return null;

      const defaults: NowPaymentsGatewaySettings = {
        enabled: false,
        min_deposit: 10,
        max_deposit: 10000,
        default_currency: 'btc',
      };

      return {
        ...defaults,
        ...(data.value as Partial<NowPaymentsGatewaySettings>),
      };
    },
  });
}

export function useBlinkPayGatewaySettings() {
  return useQuery({
    queryKey: ['blinkpay-gateway-settings'],
    queryFn: async (): Promise<BlinkPayGatewaySettings | null> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'muliwalletpay_gateway')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return null;

      const defaults: BlinkPayGatewaySettings = {
        enabled: false,
        min_deposit: 10,
        max_deposit: 10000,
        default_currency: 'USDT',
        default_network: 'tron',
      };

      return {
        ...defaults,
        ...(data.value as Partial<BlinkPayGatewaySettings>),
      };
    },
  });
}

export interface AjkerPayGatewaySettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  currency: string;
  usd_to_bdt_rate: number;
  icon_url?: string;
}

export function useAjkerPayGatewaySettings() {
  return useQuery({
    queryKey: ['ajkerpay-gateway-settings'],
    queryFn: async (): Promise<AjkerPayGatewaySettings | null> => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'ajkerpay_gateway')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return null;

      const defaults: AjkerPayGatewaySettings = {
        enabled: false,
        min_deposit: 10,
        max_deposit: 50000,
        currency: 'BDT',
        usd_to_bdt_rate: 128,
      };

      return {
        ...defaults,
        ...(data.value as Partial<AjkerPayGatewaySettings>),
      };
    },
  });
}

// Backward compatibility alias
export const useMuliWalletPayGatewaySettings = useBlinkPayGatewaySettings;
export type MuliWalletPayGatewaySettings = BlinkPayGatewaySettings;
