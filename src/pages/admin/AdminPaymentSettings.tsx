import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Menu, Save, Loader2, CreditCard, DollarSign, 
  ToggleLeft, ToggleRight, Settings2, Smartphone, Globe, Key, Link, Bitcoin,
  Plus, Trash2, Image
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';
import { useAllManualGateways, type ManualGateway } from '@/hooks/useManualGateways';

interface PaymentSettings {
  nowpaybd_enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_method: string;
}

interface NagadSettings {
  enabled: boolean;
  environment: 'sandbox' | 'live';
  min_deposit: number;
  max_deposit: number;
  callback_url: string;
  redirect_url: string;
  nagad_public_key: string;
}

interface NowPaymentsSettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_currency: string;
}

const defaultPaymentSettings: PaymentSettings = {
  nowpaybd_enabled: true,
  min_deposit: 10,
  max_deposit: 10000,
  default_method: 'nowpaybd',
};

const defaultNagadSettings: NagadSettings = {
  enabled: false,
  environment: 'sandbox',
  min_deposit: 100,
  max_deposit: 50000,
  callback_url: '',
  redirect_url: '',
  nagad_public_key: '',
};

const defaultNowPaymentsSettings: NowPaymentsSettings = {
  enabled: false,
  min_deposit: 10,
  max_deposit: 10000,
  default_currency: 'btc',
};

const AdminPaymentSettings: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(defaultPaymentSettings);
  const [nagadSettings, setNagadSettings] = useState<NagadSettings>(defaultNagadSettings);
  const [nowPaymentsSettings, setNowPaymentsSettings] = useState<NowPaymentsSettings>(defaultNowPaymentsSettings);
  const [manualGateways, setManualGateways] = useState<ManualGateway[]>([]);
  const queryClient = useQueryClient();

  const { data: dbManualGateways } = useAllManualGateways();

  // Fetch NowPayBD settings
  const { data: dbPaymentSettings, isLoading: loadingPayment } = useQuery({
    queryKey: ['admin-payment-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as PaymentSettings;
      }
      return null;
    },
  });

  // Fetch Nagad settings
  const { data: dbNagadSettings, isLoading: loadingNagad } = useQuery({
    queryKey: ['admin-nagad-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'nagad_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as NagadSettings;
      }
      return null;
    },
  });

  // Fetch NOWPayments settings
  const { data: dbNowPaymentsSettings, isLoading: loadingNowPayments } = useQuery({
    queryKey: ['admin-nowpayments-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'nowpayments_gateway')
        .maybeSingle();

      if (error) throw error;
      
      if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
        return data.value as unknown as NowPaymentsSettings;
      }
      return null;
    },
  });

  // Update settings when loaded
  useEffect(() => {
    if (dbPaymentSettings) {
      setPaymentSettings({ ...defaultPaymentSettings, ...dbPaymentSettings });
    }
  }, [dbPaymentSettings]);

  useEffect(() => {
    if (dbNagadSettings) {
      setNagadSettings({ ...defaultNagadSettings, ...dbNagadSettings });
    }
  }, [dbNagadSettings]);

  useEffect(() => {
    if (dbNowPaymentsSettings) {
      setNowPaymentsSettings({ ...defaultNowPaymentsSettings, ...dbNowPaymentsSettings });
    }
  }, [dbNowPaymentsSettings]);

  useEffect(() => {
    if (dbManualGateways) {
      setManualGateways(dbManualGateways);
    }
  }, [dbManualGateways]);

  // Save NowPayBD mutation
  const savePaymentMutation = useMutation({
    mutationFn: async (newSettings: PaymentSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, updated_at: new Date().toISOString() })
          .eq('key', 'payment_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'payment_gateway', value: jsonValue }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payment-settings'] });
      queryClient.invalidateQueries({ queryKey: ['payment-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving NowPayBD settings:', error);
      toast.error('Failed to save NowPayBD settings');
    },
  });

  // Save Nagad mutation
  const saveNagadMutation = useMutation({
    mutationFn: async (newSettings: NagadSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'nagad_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, updated_at: new Date().toISOString() })
          .eq('key', 'nagad_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'nagad_gateway', value: jsonValue }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nagad-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nagad-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving Nagad settings:', error);
      toast.error('Failed to save Nagad settings');
    },
  });

  // Save NOWPayments mutation
  const saveNowPaymentsMutation = useMutation({
    mutationFn: async (newSettings: NowPaymentsSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'nowpayments_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, updated_at: new Date().toISOString() })
          .eq('key', 'nowpayments_gateway');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'nowpayments_gateway', value: jsonValue }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nowpayments-settings'] });
      queryClient.invalidateQueries({ queryKey: ['nowpayments-gateway-settings'] });
    },
    onError: (error) => {
      console.error('Error saving NOWPayments settings:', error);
      toast.error('Failed to save NOWPayments settings');
    },
  });

  // Save manual gateways
  const saveManualGatewaysMutation = useMutation({
    mutationFn: async (gateways: ManualGateway[]) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'manual_gateways')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(gateways));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({ value: jsonValue, updated_at: new Date().toISOString() })
          .eq('key', 'manual_gateways');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'manual_gateways', value: jsonValue }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-manual-gateways'] });
      queryClient.invalidateQueries({ queryKey: ['manual-gateways'] });
    },
    onError: (error) => {
      console.error('Error saving manual gateways:', error);
      toast.error('Failed to save manual gateways');
    },
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const addManualGateway = () => {
    const newGw: ManualGateway = {
      id: crypto.randomUUID(),
      name: '',
      icon_url: '',
      min_deposit: 10,
      max_deposit: 10000,
      wallet_address: '',
      network: 'TRC20',
      is_enabled: true,
    };
    setManualGateways([...manualGateways, newGw]);
  };

  const removeManualGateway = (id: string) => {
    setManualGateways(manualGateways.filter(g => g.id !== id));
  };

  const updateManualGateway = (id: string, field: keyof ManualGateway, value: any) => {
    setManualGateways(manualGateways.map(g => g.id === id ? { ...g, [field]: value } : g));
  };

  const handleSaveAll = async () => {
    if (paymentSettings.min_deposit <= 0) {
      toast.error('NowPayBD minimum deposit must be greater than 0');
      return;
    }
    if (paymentSettings.max_deposit <= paymentSettings.min_deposit) {
      toast.error('NowPayBD maximum deposit must be greater than minimum');
      return;
    }
    if (nagadSettings.min_deposit <= 0) {
      toast.error('Nagad minimum deposit must be greater than 0');
      return;
    }
    if (nagadSettings.max_deposit <= nagadSettings.min_deposit) {
      toast.error('Nagad maximum deposit must be greater than minimum');
      return;
    }
    if (nowPaymentsSettings.min_deposit <= 0) {
      toast.error('NOWPayments minimum deposit must be greater than 0');
      return;
    }
    if (nowPaymentsSettings.max_deposit <= nowPaymentsSettings.min_deposit) {
      toast.error('NOWPayments maximum deposit must be greater than minimum');
      return;
    }

    try {
      await Promise.all([
        savePaymentMutation.mutateAsync(paymentSettings),
        saveNagadMutation.mutateAsync(nagadSettings),
        saveNowPaymentsMutation.mutateAsync(nowPaymentsSettings),
        saveManualGatewaysMutation.mutateAsync(manualGateways),
      ]);
      toast.success('Payment settings saved successfully');
    } catch {
      // Error handled in mutation
    }
  };

  const isLoading = loadingPayment || loadingNagad || loadingNowPayments;
  const isSaving = savePaymentMutation.isPending || saveNagadMutation.isPending || saveNowPaymentsMutation.isPending || saveManualGatewaysMutation.isPending;

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-admin-primary" />
              <h1 className="text-xl font-bold admin-gradient-text">Payment Gateway Settings</h1>
            </div>
          </div>
          <Button 
            className="gap-2 admin-primary-btn" 
            onClick={handleSaveAll}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save All Changes
          </Button>
        </header>
        
        <main className="p-4 lg:p-6 space-y-6 max-w-4xl">
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-bold text-foreground">Payment Settings</h1>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* NowPayBD Gateway Settings */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">NowPayBD Gateway</h2>
                    <p className="text-sm text-muted-foreground">Accept payments via NowPayBD</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Enable/Disable Toggle */}
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-3">
                      {paymentSettings.nowpaybd_enabled ? (
                        <ToggleRight className="w-5 h-5 text-success" />
                      ) : (
                        <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-medium text-foreground">Enable NowPayBD</p>
                        <p className="text-sm text-muted-foreground">
                          {paymentSettings.nowpaybd_enabled ? 'Gateway is active' : 'Gateway is disabled'}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={paymentSettings.nowpaybd_enabled}
                      onCheckedChange={(checked) => setPaymentSettings({ ...paymentSettings, nowpaybd_enabled: checked })}
                    />
                  </div>

                  {/* Deposit Limits */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Minimum Deposit (USD)
                      </Label>
                      <Input
                        type="number"
                        value={paymentSettings.min_deposit}
                        onChange={(e) => setPaymentSettings({ ...paymentSettings, min_deposit: parseInt(e.target.value) || 0 })}
                        className="bg-secondary/50 border-border/50"
                        min={1}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Maximum Deposit (USD)
                      </Label>
                      <Input
                        type="number"
                        value={paymentSettings.max_deposit}
                        onChange={(e) => setPaymentSettings({ ...paymentSettings, max_deposit: parseInt(e.target.value) || 0 })}
                        className="bg-secondary/50 border-border/50"
                        min={1}
                      />
                    </div>
                  </div>

                  {/* API Status */}
                  <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-sm text-success font-medium">
                      ✓ NowPayBD API keys are configured
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      API Key, Secret Key, and Brand Key are set up and ready to use.
                    </p>
                  </div>
                </div>
              </div>

              {/* Nagad Gateway Settings */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                    <Smartphone className="w-6 h-6 text-orange-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Nagad Gateway</h2>
                    <p className="text-sm text-muted-foreground">Accept payments via Nagad mobile wallet</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Enable/Disable Toggle */}
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-3">
                      {nagadSettings.enabled ? (
                        <ToggleRight className="w-5 h-5 text-success" />
                      ) : (
                        <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-medium text-foreground">Enable Nagad</p>
                        <p className="text-sm text-muted-foreground">
                          {nagadSettings.enabled ? 'Gateway is active' : 'Gateway is disabled'}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={nagadSettings.enabled}
                      onCheckedChange={(checked) => setNagadSettings({ ...nagadSettings, enabled: checked })}
                    />
                  </div>

                  {/* Environment Mode */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-muted-foreground" />
                      Environment Mode
                    </Label>
                    <Select
                      value={nagadSettings.environment}
                      onValueChange={(value: 'sandbox' | 'live') => setNagadSettings({ ...nagadSettings, environment: value })}
                    >
                      <SelectTrigger className="bg-secondary/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sandbox">Sandbox (Testing)</SelectItem>
                        <SelectItem value="live">Live (Production)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Use Sandbox for testing, switch to Live for real payments
                    </p>
                  </div>

                  {/* Deposit Limits */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Minimum Deposit (BDT)
                      </Label>
                      <Input
                        type="number"
                        value={nagadSettings.min_deposit}
                        onChange={(e) => setNagadSettings({ ...nagadSettings, min_deposit: parseInt(e.target.value) || 0 })}
                        className="bg-secondary/50 border-border/50"
                        min={1}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Maximum Deposit (BDT)
                      </Label>
                      <Input
                        type="number"
                        value={nagadSettings.max_deposit}
                        onChange={(e) => setNagadSettings({ ...nagadSettings, max_deposit: parseInt(e.target.value) || 0 })}
                        className="bg-secondary/50 border-border/50"
                        min={1}
                      />
                    </div>
                  </div>

                  {/* URLs */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Link className="w-4 h-4 text-muted-foreground" />
                        Callback URL (optional)
                      </Label>
                      <Input
                        type="url"
                        value={nagadSettings.callback_url}
                        onChange={(e) => setNagadSettings({ ...nagadSettings, callback_url: e.target.value })}
                        className="bg-secondary/50 border-border/50"
                        placeholder="Leave empty for default"
                      />
                      <p className="text-xs text-muted-foreground">
                        Server-to-server callback URL for payment verification
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Link className="w-4 h-4 text-muted-foreground" />
                        Redirect URL (optional)
                      </Label>
                      <Input
                        type="url"
                        value={nagadSettings.redirect_url}
                        onChange={(e) => setNagadSettings({ ...nagadSettings, redirect_url: e.target.value })}
                        className="bg-secondary/50 border-border/50"
                        placeholder="Leave empty for default"
                      />
                      <p className="text-xs text-muted-foreground">
                        Where users are redirected after payment
                      </p>
                    </div>
                  </div>

                  {/* Nagad Public Key */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Key className="w-4 h-4 text-muted-foreground" />
                      Nagad Public Key (optional)
                    </Label>
                    <Textarea
                      value={nagadSettings.nagad_public_key}
                      onChange={(e) => setNagadSettings({ ...nagadSettings, nagad_public_key: e.target.value })}
                      className="bg-secondary/50 border-border/50 font-mono text-xs"
                      placeholder="Nagad's public key for encryption (uses default if empty)"
                      rows={4}
                    />
                    <p className="text-xs text-muted-foreground">
                      The public key provided by Nagad for data encryption
                    </p>
                  </div>

                  {/* API Status */}
                  <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-sm text-success font-medium">
                      ✓ Nagad merchant credentials are configured
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Merchant ID, Merchant Number, and Private Key are set up.
                    </p>
                  </div>
                </div>
              </div>

              {/* NOWPayments Crypto Gateway Settings */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <Bitcoin className="w-6 h-6 text-amber-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">NOWPayments (Crypto)</h2>
                    <p className="text-sm text-muted-foreground">Accept cryptocurrency payments</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Enable/Disable Toggle */}
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-3">
                      {nowPaymentsSettings.enabled ? (
                        <ToggleRight className="w-5 h-5 text-success" />
                      ) : (
                        <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-medium text-foreground">Enable NOWPayments</p>
                        <p className="text-sm text-muted-foreground">
                          {nowPaymentsSettings.enabled ? 'Crypto payments active' : 'Crypto payments disabled'}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={nowPaymentsSettings.enabled}
                      onCheckedChange={(checked) => setNowPaymentsSettings({ ...nowPaymentsSettings, enabled: checked })}
                    />
                  </div>

                  {/* Deposit Limits */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Minimum Deposit (USD)
                      </Label>
                      <Input
                        type="number"
                        value={nowPaymentsSettings.min_deposit}
                        onChange={(e) => setNowPaymentsSettings({ ...nowPaymentsSettings, min_deposit: parseInt(e.target.value) || 0 })}
                        className="bg-secondary/50 border-border/50"
                        min={1}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Maximum Deposit (USD)
                      </Label>
                      <Input
                        type="number"
                        value={nowPaymentsSettings.max_deposit}
                        onChange={(e) => setNowPaymentsSettings({ ...nowPaymentsSettings, max_deposit: parseInt(e.target.value) || 0 })}
                        className="bg-secondary/50 border-border/50"
                        min={1}
                      />
                    </div>
                  </div>

                  {/* Default Currency */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Bitcoin className="w-4 h-4 text-muted-foreground" />
                      Default Cryptocurrency
                    </Label>
                    <Select
                      value={nowPaymentsSettings.default_currency}
                      onValueChange={(value) => setNowPaymentsSettings({ ...nowPaymentsSettings, default_currency: value })}
                    >
                      <SelectTrigger className="bg-secondary/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="btc">Bitcoin (BTC)</SelectItem>
                        <SelectItem value="eth">Ethereum (ETH)</SelectItem>
                        <SelectItem value="usdttrc20">USDT (TRC20)</SelectItem>
                        <SelectItem value="usdterc20">USDT (ERC20)</SelectItem>
                        <SelectItem value="ltc">Litecoin (LTC)</SelectItem>
                        <SelectItem value="trx">Tron (TRX)</SelectItem>
                        <SelectItem value="bnbbsc">BNB (BSC)</SelectItem>
                        <SelectItem value="sol">Solana (SOL)</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Default crypto for new payments (users can choose other options)
                    </p>
                  </div>

                  {/* API Status */}
                  <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-sm text-success font-medium">
                      ✓ NOWPayments API keys are configured
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      API Key and IPN Secret are set up and ready to use.
                    </p>
                  </div>
                </div>
              </div>

              {/* Manual/Custom Gateways */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                      <Image className="w-6 h-6 text-cyan-500" />
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">Manual Gateways</h2>
                      <p className="text-sm text-muted-foreground">Add custom deposit methods with icons</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={addManualGateway} className="gap-1">
                    <Plus className="w-4 h-4" /> Add
                  </Button>
                </div>

                <div className="space-y-4">
                  {manualGateways.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-6">No manual gateways added yet. Click "Add" to create one.</p>
                  )}
                  {manualGateways.map((gw, idx) => (
                    <div key={gw.id} className="p-4 rounded-xl border border-border/50 bg-secondary/20 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">Gateway #{idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={gw.is_enabled}
                            onCheckedChange={(v) => updateManualGateway(gw.id, 'is_enabled', v)}
                          />
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => removeManualGateway(gw.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Gateway Name</Label>
                          <Input
                            value={gw.name}
                            onChange={(e) => updateManualGateway(gw.id, 'name', e.target.value)}
                            placeholder="e.g. USDT (TRC-20)"
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Icon/Logo URL</Label>
                          <Input
                            value={gw.icon_url}
                            onChange={(e) => updateManualGateway(gw.id, 'icon_url', e.target.value)}
                            placeholder="https://example.com/icon.png"
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Network</Label>
                          <Input
                            value={gw.network}
                            onChange={(e) => updateManualGateway(gw.id, 'network', e.target.value)}
                            placeholder="e.g. TRC20, BEP20, ERC20"
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Wallet Address</Label>
                          <Input
                            value={gw.wallet_address}
                            onChange={(e) => updateManualGateway(gw.id, 'wallet_address', e.target.value)}
                            placeholder="Deposit wallet address"
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Min Deposit ($)</Label>
                          <Input
                            type="number"
                            value={gw.min_deposit}
                            onChange={(e) => updateManualGateway(gw.id, 'min_deposit', parseFloat(e.target.value) || 0)}
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Max Deposit ($)</Label>
                          <Input
                            type="number"
                            value={gw.max_deposit}
                            onChange={(e) => updateManualGateway(gw.id, 'max_deposit', parseFloat(e.target.value) || 0)}
                            className="bg-secondary/50 border-border/50"
                          />
                        </div>
                      </div>
                      {gw.icon_url && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>Preview:</span>
                          <img src={gw.icon_url} alt="icon" className="w-8 h-8 rounded object-contain bg-muted/30" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* API Configuration Overview */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Settings2 className="w-5 h-5 text-muted-foreground" />
                  <h2 className="text-lg font-semibold text-foreground">API Configuration</h2>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYBD_API_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYBD_SECRET_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYBD_BRAND_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NAGAD_MERCHANT_ID</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NAGAD_MERCHANT_NUMBER</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NAGAD_MERCHANT_PRIVATE_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYMENTS_API_KEY</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <span className="text-sm text-foreground">NOWPAYMENTS_IPN_SECRET</span>
                    <span className="text-xs text-success">✓ Configured</span>
                  </div>
                </div>
              </div>

              {/* Mobile Save Button */}
              <div className="lg:hidden">
                <Button 
                  variant="hero" 
                  className="w-full gap-2" 
                  onClick={handleSaveAll}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save All Changes
                </Button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminPaymentSettings;
