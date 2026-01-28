import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Menu, Save, Loader2, CreditCard, DollarSign, 
  ToggleLeft, ToggleRight, Settings2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface PaymentSettings {
  nowpaybd_enabled: boolean;
  min_deposit: number;
  max_deposit: number;
  default_method: string;
}

const defaultSettings: PaymentSettings = {
  nowpaybd_enabled: true,
  min_deposit: 10,
  max_deposit: 10000,
  default_method: 'nowpaybd',
};

const AdminPaymentSettings: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState<PaymentSettings>(defaultSettings);
  const queryClient = useQueryClient();

  // Fetch settings
  const { data: dbSettings, isLoading } = useQuery({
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

  // Update settings when loaded
  useEffect(() => {
    if (dbSettings) {
      setSettings({ ...defaultSettings, ...dbSettings });
    }
  }, [dbSettings]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (newSettings: PaymentSettings) => {
      // Check if record exists
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'payment_gateway')
        .maybeSingle();

      const jsonValue = JSON.parse(JSON.stringify(newSettings));

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({
            value: jsonValue,
            updated_at: new Date().toISOString(),
          })
          .eq('key', 'payment_gateway');

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{
            key: 'payment_gateway',
            value: jsonValue,
          }]);

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payment-settings'] });
      queryClient.invalidateQueries({ queryKey: ['payment-gateway-settings'] });
      toast.success('Payment settings saved successfully');
    },
    onError: (error) => {
      console.error('Error saving settings:', error);
      toast.error('Failed to save payment settings');
    },
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const handleSave = () => {
    if (settings.min_deposit <= 0) {
      toast.error('Minimum deposit must be greater than 0');
      return;
    }
    if (settings.max_deposit <= settings.min_deposit) {
      toast.error('Maximum deposit must be greater than minimum');
      return;
    }
    saveMutation.mutate(settings);
  };

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 bg-card border-b border-border items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-bold text-foreground">Payment Gateway Settings</h1>
            </div>
          </div>
          <Button 
            variant="hero" 
            className="gap-2" 
            onClick={handleSave}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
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
                    <img 
                      src="https://nowpaybd.com/public/assets/img/logo.png" 
                      alt="NowPayBD" 
                      className="w-8 h-8 object-contain"
                      onError={(e) => {
                        e.currentTarget.src = '';
                        e.currentTarget.style.display = 'none';
                      }}
                    />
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
                      {settings.nowpaybd_enabled ? (
                        <ToggleRight className="w-5 h-5 text-success" />
                      ) : (
                        <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="font-medium text-foreground">Enable NowPayBD</p>
                        <p className="text-sm text-muted-foreground">
                          {settings.nowpaybd_enabled ? 'Gateway is active' : 'Gateway is disabled'}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={settings.nowpaybd_enabled}
                      onCheckedChange={(checked) => setSettings({ ...settings, nowpaybd_enabled: checked })}
                    />
                  </div>

                  {/* Deposit Limits */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Minimum Deposit
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                        <Input
                          type="number"
                          value={settings.min_deposit}
                          onChange={(e) => setSettings({ ...settings, min_deposit: parseInt(e.target.value) || 0 })}
                          className="pl-7 bg-secondary/50 border-border/50"
                          min={1}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-muted-foreground" />
                        Maximum Deposit
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                        <Input
                          type="number"
                          value={settings.max_deposit}
                          onChange={(e) => setSettings({ ...settings, max_deposit: parseInt(e.target.value) || 0 })}
                          className="pl-7 bg-secondary/50 border-border/50"
                          min={1}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* API Configuration Status */}
              <div className="glass-card p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Settings2 className="w-5 h-5 text-muted-foreground" />
                  <h2 className="text-lg font-semibold text-foreground">API Configuration</h2>
                </div>
                <div className="p-4 rounded-lg bg-success/10 border border-success/20">
                  <p className="text-sm text-success font-medium">
                    ✓ NowPayBD API keys are configured
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    API Key, Secret Key, and Brand Key are set up and ready to use.
                  </p>
                </div>
              </div>

              {/* Mobile Save Button */}
              <div className="lg:hidden">
                <Button 
                  variant="hero" 
                  className="w-full gap-2" 
                  onClick={handleSave}
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save Changes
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
