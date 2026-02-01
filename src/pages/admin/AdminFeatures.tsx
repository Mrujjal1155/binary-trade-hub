import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Save, Loader2, ToggleLeft, ToggleRight, Gift, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface FeatureToggles {
  market: boolean;
  analytics: boolean;
  top: boolean;
  signals: boolean;
  deposit: boolean;
  withdrawal: boolean;
  transactions: boolean;
  trades: boolean;
  bonus_enabled: boolean;
  bonus_text: string;
  bonus_percentage: number;
  // Settings page features
  notifications_enabled: boolean;
  language_enabled: boolean;
  security_enabled: boolean;
  help_center_enabled: boolean;
  terms_enabled: boolean;
  privacy_enabled: boolean;
  // Refund settings
  refund_enabled: boolean;
  refund_percentage: number;
  // Tournament & Copy Trading
  tournaments_enabled: boolean;
  copy_trading_enabled: boolean;
}

const defaultToggles: FeatureToggles = {
  market: true,
  analytics: true,
  top: true,
  signals: true,
  deposit: true,
  withdrawal: true,
  transactions: true,
  trades: true,
  bonus_enabled: true,
  bonus_text: "Get a 70% bonus on your first deposit!",
  bonus_percentage: 70,
  // Settings page features
  notifications_enabled: true,
  language_enabled: true,
  security_enabled: true,
  help_center_enabled: true,
  terms_enabled: true,
  privacy_enabled: true,
  // Refund settings
  refund_enabled: true,
  refund_percentage: 100,
  // Tournament & Copy Trading
  tournaments_enabled: true,
  copy_trading_enabled: true,
};

const AdminFeatures: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toggles, setToggles] = useState<FeatureToggles>(defaultToggles);
  const queryClient = useQueryClient();

  const { data: dbToggles, isLoading } = useQuery({
    queryKey: ['admin-feature-toggles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'feature_toggles')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return defaultToggles;
      return { ...defaultToggles, ...(data.value as Record<string, unknown>) } as FeatureToggles;
    },
  });

  useEffect(() => {
    if (dbToggles) {
      setToggles({ ...defaultToggles, ...dbToggles });
    }
  }, [dbToggles]);

  const saveMutation = useMutation({
    mutationFn: async (newToggles: FeatureToggles) => {
      // First check if record exists
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'feature_toggles')
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({
            value: newToggles as any,
            updated_at: new Date().toISOString(),
          })
          .eq('key', 'feature_toggles');

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{
            key: 'feature_toggles',
            value: newToggles as any,
          }]);

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feature-toggles'] });
      queryClient.invalidateQueries({ queryKey: ['feature-toggles'] });
      toast.success('Feature settings saved successfully');
    },
    onError: (error) => {
      console.error('Error saving features:', error);
      toast.error('Failed to save feature settings');
    },
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const handleSave = () => {
    saveMutation.mutate(toggles);
  };

  const featureItems = [
    { key: 'market' as const, label: 'Market', description: 'Asset list with Forex & Crypto pairs' },
    { key: 'analytics' as const, label: 'Analytics', description: 'User trading statistics and charts' },
    { key: 'top' as const, label: 'TOP / Leaderboard', description: 'Trading leaderboard and rankings' },
    { key: 'signals' as const, label: 'Signals', description: 'AI-powered trading signals' },
    { key: 'deposit' as const, label: 'Deposit', description: 'User deposit functionality' },
    { key: 'withdrawal' as const, label: 'Withdrawal', description: 'User withdrawal requests' },
    { key: 'transactions' as const, label: 'Transactions', description: 'Transaction history view' },
    { key: 'trades' as const, label: 'Trades', description: 'Trade history and open positions' },
    { key: 'tournaments_enabled' as const, label: 'Tournaments', description: 'Trading tournaments and competitions' },
    { key: 'copy_trading_enabled' as const, label: 'Copy Trading', description: 'Copy professional traders' },
  ];

  const settingsFeatureItems = [
    { key: 'notifications_enabled' as const, label: 'Notifications', description: 'Enable notification settings' },
    { key: 'language_enabled' as const, label: 'Language', description: 'Show language selector' },
    { key: 'security_enabled' as const, label: 'Security', description: 'Security settings section' },
    { key: 'help_center_enabled' as const, label: 'Help Center', description: 'Help & support section' },
    { key: 'terms_enabled' as const, label: 'Terms of Service', description: 'Terms & conditions link' },
    { key: 'privacy_enabled' as const, label: 'Privacy Policy', description: 'Privacy policy link' },
  ];

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <h1 className="text-xl font-bold admin-gradient-text">Feature Management</h1>
          <Button 
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="admin-primary-btn gap-2"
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
          {/* Feature Toggles */}
          <div className="admin-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-admin-primary/10 flex items-center justify-center">
                <ToggleLeft className="w-5 h-5 text-admin-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-admin-foreground">User Features</h2>
                <p className="text-sm text-admin-muted-foreground">Enable or disable features for all users</p>
              </div>
            </div>

            <div className="space-y-4">
              {featureItems.map((item) => (
                <div 
                  key={item.key}
                  className="flex items-center justify-between p-4 rounded-xl bg-admin-muted/30 border border-admin-border/50"
                >
                  <div>
                    <p className="font-medium text-admin-foreground">{item.label}</p>
                    <p className="text-sm text-admin-muted-foreground">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${toggles[item.key] ? 'text-success' : 'text-admin-muted-foreground'}`}>
                      {toggles[item.key] ? 'Enabled' : 'Disabled'}
                    </span>
                    <Switch
                      checked={toggles[item.key]}
                      onCheckedChange={(checked) => setToggles({ ...toggles, [item.key]: checked })}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Settings Page Features */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <ToggleRight className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Settings Page Features</h2>
                <p className="text-sm text-muted-foreground">Control what users see in their settings</p>
              </div>
            </div>

            <div className="space-y-4">
              {settingsFeatureItems.map((item) => (
                <div 
                  key={item.key}
                  className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/50"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-medium ${toggles[item.key] ? 'text-success' : 'text-muted-foreground'}`}>
                      {toggles[item.key] ? 'Enabled' : 'Disabled'}
                    </span>
                    <Switch
                      checked={toggles[item.key]}
                      onCheckedChange={(checked) => setToggles({ ...toggles, [item.key]: checked })}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bonus Settings */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                <Gift className="w-5 h-5 text-success" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Bonus Banner</h2>
                <p className="text-sm text-muted-foreground">Configure the promotional bonus banner</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/50">
                <div>
                  <p className="font-medium text-foreground">Enable Bonus Banner</p>
                  <p className="text-sm text-muted-foreground">Show promotional banner in trading screen</p>
                </div>
                <Switch
                  checked={toggles.bonus_enabled}
                  onCheckedChange={(checked) => setToggles({ ...toggles, bonus_enabled: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label>Bonus Text</Label>
                <Input
                  value={toggles.bonus_text}
                  onChange={(e) => setToggles({ ...toggles, bonus_text: e.target.value })}
                  className="bg-secondary/50 border-border/50"
                  placeholder="Enter bonus banner text..."
                />
              </div>

              <div className="space-y-2">
                <Label>Bonus Percentage (%)</Label>
                <Input
                  type="number"
                  value={toggles.bonus_percentage}
                  onChange={(e) => setToggles({ ...toggles, bonus_percentage: parseInt(e.target.value) || 0 })}
                  className="bg-secondary/50 border-border/50"
                  min="0"
                  max="100"
                />
              </div>

              {/* Preview */}
              {toggles.bonus_enabled && (
                <div className="mt-4">
                  <Label className="mb-2 block">Preview</Label>
                  <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-success/20 via-success/10 to-success/20 border border-success/30">
                    <span className="px-2 py-0.5 rounded-full bg-success text-white text-xs font-bold">
                      {toggles.bonus_percentage}%
                    </span>
                    <span className="text-xs text-success font-medium">{toggles.bonus_text}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Refund Settings */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Refund System (Tie)</h2>
                <p className="text-sm text-muted-foreground">Configure trade refund when entry = exit price</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/50">
                <div>
                  <p className="font-medium text-foreground">Enable Refund System</p>
                  <p className="text-sm text-muted-foreground">Refund trades when entry price equals exit price</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium ${toggles.refund_enabled ? 'text-success' : 'text-muted-foreground'}`}>
                    {toggles.refund_enabled ? 'Enabled' : 'Disabled'}
                  </span>
                  <Switch
                    checked={toggles.refund_enabled}
                    onCheckedChange={(checked) => setToggles({ ...toggles, refund_enabled: checked })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Refund Percentage (%)</Label>
                <Input
                  type="number"
                  value={toggles.refund_percentage}
                  onChange={(e) => setToggles({ ...toggles, refund_percentage: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) })}
                  className="bg-secondary/50 border-border/50"
                  min="0"
                  max="100"
                  disabled={!toggles.refund_enabled}
                />
                <p className="text-xs text-muted-foreground">
                  When a trade ties (entry = exit price), return {toggles.refund_percentage}% of the trade amount
                </p>
              </div>

              {/* Info Box */}
              <div className="p-4 rounded-xl bg-warning/10 border border-warning/30">
                <p className="text-sm text-warning font-medium mb-2">How Refund Works:</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• If entry price = exit price → Trade is marked as "REFUND"</li>
                  <li>• User receives {toggles.refund_percentage}% of their trade amount back</li>
                  <li>• No profit, no loss for the user on refunded trades</li>
                  <li>• Refunded trades appear with a yellow "REFUND" badge</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Mobile Save Button */}
          <div className="lg:hidden">
            <Button 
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
        </main>
      </div>
    </div>
  );
};

export default AdminFeatures;
