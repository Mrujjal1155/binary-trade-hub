import React, { useState, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Save, AlertTriangle, Loader2, Upload, Image, Globe, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface BrandingSettings {
  siteName: string;
  siteDescription: string;
  logoUrl: string;
  faviconUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  twitterSite: string;
}

interface PlatformSettings {
  platformName: string;
  defaultDemoBalance: number;
  minTradeAmount: number;
  maxTradeAmount: number;
  minWithdrawal: number;
  maintenanceMode: boolean;
  allowNewRegistrations: boolean;
  requireEmailVerification: boolean;
  riskWarning: string;
  termsUrl: string;
  privacyUrl: string;
}

const defaultBranding: BrandingSettings = {
  siteName: 'BinaryTrader',
  siteDescription: 'The next generation binary options trading platform for Forex and Cryptocurrency markets.',
  logoUrl: '',
  faviconUrl: '',
  ogTitle: 'BinaryTrader - Trade Smarter',
  ogDescription: 'Start trading binary options on Forex and Crypto markets with our advanced platform.',
  ogImage: '',
  twitterCard: 'summary_large_image',
  twitterSite: '@BinaryTrader',
};

const defaultSettings: PlatformSettings = {
  platformName: 'BinaryTrader',
  defaultDemoBalance: 10000,
  minTradeAmount: 1,
  maxTradeAmount: 10000,
  minWithdrawal: 10,
  maintenanceMode: false,
  allowNewRegistrations: true,
  requireEmailVerification: false,
  riskWarning: 'Trading binary options involves significant risk and may not be suitable for all investors. You should carefully consider your investment objectives, experience level, and risk appetite. Past performance is not indicative of future results.',
  termsUrl: '/terms',
  privacyUrl: '/privacy',
};

const AdminSettings: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState<PlatformSettings>(defaultSettings);
  const [branding, setBranding] = useState<BrandingSettings>(defaultBranding);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingOgImage, setUploadingOgImage] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const ogImageInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch settings from database
  const { data: dbSettings, isLoading } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('*');

      if (error) throw error;

      // Convert array of settings to object
      const settingsObj: Record<string, any> = {};
      data?.forEach(item => {
        settingsObj[item.key] = item.value;
      });

      return settingsObj;
    },
  });

  // Update settings when loaded
  useEffect(() => {
    if (dbSettings) {
      setSettings(prev => ({
        ...prev,
        ...Object.keys(dbSettings).reduce((acc, key) => {
          const value = dbSettings[key];
          // Handle nested JSON values
          if (typeof value === 'object' && value !== null) {
            return { ...acc, ...value };
          }
          return { ...acc, [key]: value };
        }, {}),
      }));
    }
  }, [dbSettings]);

  // Save settings mutation
  const saveMutation = useMutation({
    mutationFn: async (newSettings: PlatformSettings) => {
      // Upsert each setting
      const upserts = [
        { key: 'general', value: { 
          platformName: newSettings.platformName,
          defaultDemoBalance: newSettings.defaultDemoBalance,
          minTradeAmount: newSettings.minTradeAmount,
          maxTradeAmount: newSettings.maxTradeAmount,
          minWithdrawal: newSettings.minWithdrawal,
        }},
        { key: 'security', value: {
          maintenanceMode: newSettings.maintenanceMode,
          allowNewRegistrations: newSettings.allowNewRegistrations,
          requireEmailVerification: newSettings.requireEmailVerification,
        }},
        { key: 'legal', value: {
          riskWarning: newSettings.riskWarning,
          termsUrl: newSettings.termsUrl,
          privacyUrl: newSettings.privacyUrl,
        }},
      ];

      for (const setting of upserts) {
        const { error } = await supabase
          .from('platform_settings')
          .upsert({ 
            key: setting.key, 
            value: setting.value,
            updated_at: new Date().toISOString(),
          }, { 
            onConflict: 'key' 
          });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-settings'] });
      toast.success('Settings saved successfully');
    },
    onError: (error) => {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    },
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const handleSave = () => {
    saveMutation.mutate(settings);
  };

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
            <h1 className="text-xl font-bold admin-gradient-text">Platform Settings</h1>
          </div>
          <Button 
            className="gap-2 admin-primary-btn" 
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
          {/* General Settings */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-6 text-foreground">General Settings</h2>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Platform Name</Label>
                <Input
                  value={settings.platformName}
                  onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                  className="bg-secondary/50 border-border/50"
                />
              </div>
              <div className="space-y-2">
                <Label>Default Demo Balance ($)</Label>
                <Input
                  type="number"
                  value={settings.defaultDemoBalance}
                  onChange={(e) => setSettings({ ...settings, defaultDemoBalance: parseInt(e.target.value) || 0 })}
                  className="bg-secondary/50 border-border/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Min Trade Amount ($)</Label>
                  <Input
                    type="number"
                    value={settings.minTradeAmount}
                    onChange={(e) => setSettings({ ...settings, minTradeAmount: parseInt(e.target.value) || 1 })}
                    className="bg-secondary/50 border-border/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Trade Amount ($)</Label>
                  <Input
                    type="number"
                    value={settings.maxTradeAmount}
                    onChange={(e) => setSettings({ ...settings, maxTradeAmount: parseInt(e.target.value) || 10000 })}
                    className="bg-secondary/50 border-border/50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Minimum Withdrawal ($)</Label>
                <Input
                  type="number"
                  value={settings.minWithdrawal}
                  onChange={(e) => setSettings({ ...settings, minWithdrawal: parseInt(e.target.value) || 10 })}
                  className="bg-secondary/50 border-border/50"
                />
              </div>
            </div>
          </div>

          {/* Security Settings */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-6 text-foreground">Security & Access</h2>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">Allow New Registrations</p>
                  <p className="text-sm text-muted-foreground">Enable or disable new user signups</p>
                </div>
                <Switch
                  checked={settings.allowNewRegistrations}
                  onCheckedChange={(checked) => setSettings({ ...settings, allowNewRegistrations: checked })}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">Require Email Verification</p>
                  <p className="text-sm text-muted-foreground">Users must verify email before trading</p>
                </div>
                <Switch
                  checked={settings.requireEmailVerification}
                  onCheckedChange={(checked) => setSettings({ ...settings, requireEmailVerification: checked })}
                />
              </div>
            </div>
          </div>

          {/* Legal & Content */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-6 text-foreground">Legal & Content</h2>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Risk Warning Message</Label>
                <Textarea
                  value={settings.riskWarning}
                  onChange={(e) => setSettings({ ...settings, riskWarning: e.target.value })}
                  className="bg-secondary/50 border-border/50 min-h-[120px]"
                  placeholder="Enter the risk warning message shown to users..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Terms of Service URL</Label>
                  <Input
                    value={settings.termsUrl}
                    onChange={(e) => setSettings({ ...settings, termsUrl: e.target.value })}
                    className="bg-secondary/50 border-border/50"
                    placeholder="/terms"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Privacy Policy URL</Label>
                  <Input
                    value={settings.privacyUrl}
                    onChange={(e) => setSettings({ ...settings, privacyUrl: e.target.value })}
                    className="bg-secondary/50 border-border/50"
                    placeholder="/privacy"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Maintenance Mode */}
          <div className="glass-card p-6 border-destructive/20">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-foreground">Maintenance Mode</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  When enabled, all users will see a maintenance page and won't be able to trade.
                </p>
                <div className="flex items-center justify-between p-4 rounded-lg bg-destructive/10">
                  <span className="font-medium text-foreground">Enable Maintenance Mode</span>
                  <Switch
                    checked={settings.maintenanceMode}
                    onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
                  />
                </div>
              </div>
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
        </main>
      </div>
    </div>
  );
};

export default AdminSettings;
