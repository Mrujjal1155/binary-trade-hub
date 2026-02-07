import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Zap, Save, Loader2, RefreshCw, Link, Settings } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface MuliWalletPaySettings {
  enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_currency: string;
  default_network: string;
}

const AdminMuliWalletPaySettings: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState<MuliWalletPaySettings>({
    enabled: false,
    min_deposit: 10,
    max_deposit: 10000,
    default_currency: 'USDT',
    default_network: 'tron',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'muliwalletpay_gateway')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (data?.value) {
        setSettings({
          ...settings,
          ...(data.value as Partial<MuliWalletPaySettings>),
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settingsValue = {
        enabled: settings.enabled,
        min_deposit: settings.min_deposit,
        max_deposit: settings.max_deposit,
        default_currency: settings.default_currency,
        default_network: settings.default_network,
      };

      // First check if setting exists
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'muliwalletpay_gateway')
        .maybeSingle();

      if (existing) {
        // Update existing
        const { error } = await supabase
          .from('platform_settings')
          .update({
            value: settingsValue as never,
            updated_at: new Date().toISOString(),
          })
          .eq('key', 'muliwalletpay_gateway');
        if (error) throw error;
      } else {
        // Insert new
        const { error } = await supabase
          .from('platform_settings')
          .insert([{
            key: 'muliwalletpay_gateway',
            value: settingsValue as never,
            is_public: false,
            updated_at: new Date().toISOString(),
          }]);
        if (error) throw error;
      }

      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const networks = [
    { value: 'tron', label: 'TRON (TRC20)' },
    { value: 'bsc', label: 'BSC (BEP20)' },
    { value: 'ton', label: 'TON' },
    { value: 'sui', label: 'Sui' },
  ];

  const currencies = [
    { value: 'USDT', label: 'USDT' },
    { value: 'TRX', label: 'TRX' },
    { value: 'BNB', label: 'BNB' },
    { value: 'TON', label: 'TON' },
    { value: 'SUI', label: 'SUI' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <Zap className="w-6 h-6 text-violet-500" />
                MuliWalletPay Settings
              </h1>
              <p className="text-muted-foreground">Configure cryptocurrency payment gateway</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={fetchSettings} disabled={loading}>
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid gap-6">
              {/* Gateway Status */}
              <Card className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">Gateway Status</h3>
                    <p className="text-sm text-muted-foreground">
                      Enable or disable MuliWalletPay cryptocurrency payments
                    </p>
                  </div>
                  <Switch
                    checked={settings.enabled}
                    onCheckedChange={(checked) => setSettings({ ...settings, enabled: checked })}
                  />
                </div>
              </Card>

              {/* Deposit Limits */}
              <Card className="p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Settings className="w-5 h-5 text-muted-foreground" />
                  <h3 className="text-lg font-semibold text-foreground">Deposit Limits</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Minimum Deposit (USD)</Label>
                    <Input
                      type="number"
                      value={settings.min_deposit}
                      onChange={(e) => setSettings({ ...settings, min_deposit: parseFloat(e.target.value) || 0 })}
                      min={1}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Maximum Deposit (USD)</Label>
                    <Input
                      type="number"
                      value={settings.max_deposit}
                      onChange={(e) => setSettings({ ...settings, max_deposit: parseFloat(e.target.value) || 0 })}
                      min={1}
                    />
                  </div>
                </div>
              </Card>

              {/* Default Settings */}
              <Card className="p-6 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Link className="w-5 h-5 text-muted-foreground" />
                  <h3 className="text-lg font-semibold text-foreground">Default Payment Settings</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Default Currency</Label>
                    <Select
                      value={settings.default_currency}
                      onValueChange={(value) => setSettings({ ...settings, default_currency: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        {currencies.map((currency) => (
                          <SelectItem key={currency.value} value={currency.value}>
                            {currency.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Default Network</Label>
                    <Select
                      value={settings.default_network}
                      onValueChange={(value) => setSettings({ ...settings, default_network: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select network" />
                      </SelectTrigger>
                      <SelectContent>
                        {networks.map((network) => (
                          <SelectItem key={network.value} value={network.value}>
                            {network.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Card>

              {/* API Configuration Info */}
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="w-5 h-5 text-violet-500" />
                  <h3 className="text-lg font-semibold text-foreground">API Configuration</h3>
                </div>
                <div className="p-4 rounded-lg bg-violet-500/10 border border-violet-500/20">
                  <p className="text-sm text-foreground mb-2">
                    <strong>Secret Key:</strong> The MULIWALLETPAY_SECRET_KEY is securely stored in your backend secrets.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    To update the API key, contact your administrator or update the secret in the backend configuration.
                  </p>
                </div>
              </Card>

              {/* Supported Networks Info */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Supported Networks</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {networks.map((network) => (
                    <div key={network.value} className="p-3 rounded-lg bg-secondary/30 text-center">
                      <p className="font-medium text-foreground">{network.label}</p>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Save Button */}
              <Button onClick={handleSave} disabled={saving} className="w-full md:w-auto">
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Settings
                  </>
                )}
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminMuliWalletPaySettings;
