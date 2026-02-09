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
  siteName: 'Binary Trade Hub',
  siteDescription: 'The next generation binary options trading platform for Forex and Cryptocurrency markets.',
  logoUrl: '',
  faviconUrl: '',
  ogTitle: 'Binary Trade Hub - Trade Smarter',
  ogDescription: 'Start trading binary options on Forex and Crypto markets with our advanced platform.',
  ogImage: '',
  twitterCard: 'summary_large_image',
  twitterSite: '@BinaryTradeHub',
};

const defaultSettings: PlatformSettings = {
  platformName: 'Binary Trade Hub',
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
      // Handle platform settings
      setSettings(prev => ({
        ...prev,
        ...Object.keys(dbSettings).reduce((acc, key) => {
          if (key === 'branding') return acc; // Skip branding, handled separately
          const value = dbSettings[key];
          if (typeof value === 'object' && value !== null) {
            return { ...acc, ...value };
          }
          return { ...acc, [key]: value };
        }, {}),
      }));
      
      // Handle branding settings
      if (dbSettings.branding) {
        setBranding(prev => ({ ...prev, ...dbSettings.branding }));
      }
    }
  }, [dbSettings]);

  // Upload file to storage
  const uploadFile = async (file: File, folder: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}/${Date.now()}.${fileExt}`;
    
    const { error } = await supabase.storage
      .from('branding')
      .upload(fileName, file, { upsert: true });
    
    if (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload file');
      return null;
    }
    
    const { data: urlData } = supabase.storage
      .from('branding')
      .getPublicUrl(fileName);
    
    return urlData.publicUrl;
  };

  // Handle logo upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingLogo(true);
    const url = await uploadFile(file, 'logo');
    if (url) {
      setBranding(prev => ({ ...prev, logoUrl: url }));
      toast.success('Logo uploaded');
    }
    setUploadingLogo(false);
  };

  // Handle favicon upload
  const handleFaviconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingFavicon(true);
    const url = await uploadFile(file, 'favicon');
    if (url) {
      setBranding(prev => ({ ...prev, faviconUrl: url }));
      toast.success('Favicon uploaded');
    }
    setUploadingFavicon(false);
  };

  // Handle OG image upload
  const handleOgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploadingOgImage(true);
    const url = await uploadFile(file, 'og-image');
    if (url) {
      setBranding(prev => ({ ...prev, ogImage: url }));
      toast.success('OG Image uploaded');
    }
    setUploadingOgImage(false);
  };

  // Save settings mutation
  const saveMutation = useMutation({
    mutationFn: async (data: { settings: PlatformSettings; branding: BrandingSettings }) => {
      // Upsert each setting
      const upserts: Array<{ key: string; value: Record<string, unknown>; is_public?: boolean }> = [
        { key: 'general', value: { 
          platformName: data.settings.platformName,
          defaultDemoBalance: data.settings.defaultDemoBalance,
          minTradeAmount: data.settings.minTradeAmount,
          maxTradeAmount: data.settings.maxTradeAmount,
          minWithdrawal: data.settings.minWithdrawal,
        }},
        { key: 'security', value: {
          maintenanceMode: data.settings.maintenanceMode,
          allowNewRegistrations: data.settings.allowNewRegistrations,
          requireEmailVerification: data.settings.requireEmailVerification,
        }},
        { key: 'legal', value: {
          riskWarning: data.settings.riskWarning,
          termsUrl: data.settings.termsUrl,
          privacyUrl: data.settings.privacyUrl,
        }},
        { key: 'branding', value: data.branding as unknown as Record<string, unknown>, is_public: true },
      ];

      for (const setting of upserts) {
        const { error } = await supabase
          .from('platform_settings')
          .upsert({ 
            key: setting.key, 
            value: setting.value as unknown as import('@/integrations/supabase/types').Json,
            is_public: setting.is_public ?? false,
            updated_at: new Date().toISOString(),
          }, { 
            onConflict: 'key' 
          });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-settings'] });
      queryClient.invalidateQueries({ queryKey: ['branding-settings'] });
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
    saveMutation.mutate({ settings, branding });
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
          {/* Branding & SEO Settings */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Branding & SEO</h2>
                <p className="text-sm text-muted-foreground">Website name, logo, favicon, and meta tags</p>
              </div>
            </div>
            
            <div className="space-y-6">
              {/* Site Name & Description */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Site Name</Label>
                  <Input
                    value={branding.siteName}
                    onChange={(e) => setBranding({ ...branding, siteName: e.target.value })}
                    className="bg-secondary/50 border-border/50"
                    placeholder="Binary Trade Hub"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Twitter/X Handle</Label>
                  <Input
                    value={branding.twitterSite}
                    onChange={(e) => setBranding({ ...branding, twitterSite: e.target.value })}
                    className="bg-secondary/50 border-border/50"
                    placeholder="@YourHandle"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Site Description</Label>
                <Textarea
                  value={branding.siteDescription}
                  onChange={(e) => setBranding({ ...branding, siteDescription: e.target.value })}
                  className="bg-secondary/50 border-border/50 min-h-[80px]"
                  placeholder="Brief description of your platform..."
                />
              </div>

              {/* Logo & Favicon Upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Logo Upload */}
                <div className="space-y-3">
                  <Label>Logo</Label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-secondary/50 border border-border/50 flex items-center justify-center overflow-hidden">
                      {branding.logoUrl ? (
                        <img src={branding.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                      ) : (
                        <Image className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLogoUpload}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={uploadingLogo}
                        className="w-full"
                      >
                        {uploadingLogo ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Upload className="w-4 h-4 mr-2" />
                        )}
                        Upload Logo
                      </Button>
                      <p className="text-xs text-muted-foreground mt-1">Recommended: 200x200px PNG</p>
                    </div>
                  </div>
                </div>

                {/* Favicon Upload */}
                <div className="space-y-3">
                  <Label>Favicon</Label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-secondary/50 border border-border/50 flex items-center justify-center overflow-hidden">
                      {branding.faviconUrl ? (
                        <img src={branding.faviconUrl} alt="Favicon" className="w-12 h-12 object-contain" />
                      ) : (
                        <Image className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <input
                        ref={faviconInputRef}
                        type="file"
                        accept="image/*,.ico"
                        className="hidden"
                        onChange={handleFaviconUpload}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => faviconInputRef.current?.click()}
                        disabled={uploadingFavicon}
                        className="w-full"
                      >
                        {uploadingFavicon ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Upload className="w-4 h-4 mr-2" />
                        )}
                        Upload Favicon
                      </Button>
                      <p className="text-xs text-muted-foreground mt-1">Recommended: 32x32px ICO/PNG</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Social Media / Open Graph Settings */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <Share2 className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Social Media Preview</h2>
                <p className="text-sm text-muted-foreground">How your site appears when shared on social media</p>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>OG Title</Label>
                  <Input
                    value={branding.ogTitle}
                    onChange={(e) => setBranding({ ...branding, ogTitle: e.target.value })}
                    className="bg-secondary/50 border-border/50"
                    placeholder="Your Site Title"
                  />
                  <p className="text-xs text-muted-foreground">Title shown when shared (max 60 chars)</p>
                </div>
                <div className="space-y-2">
                  <Label>Twitter Card Type</Label>
                  <Input
                    value={branding.twitterCard}
                    onChange={(e) => setBranding({ ...branding, twitterCard: e.target.value })}
                    className="bg-secondary/50 border-border/50"
                    placeholder="summary_large_image"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>OG Description</Label>
                <Textarea
                  value={branding.ogDescription}
                  onChange={(e) => setBranding({ ...branding, ogDescription: e.target.value })}
                  className="bg-secondary/50 border-border/50 min-h-[80px]"
                  placeholder="Description shown when shared on social media (max 160 chars)"
                />
              </div>

              {/* OG Image Upload */}
              <div className="space-y-3">
                <Label>OG Image (Social Share Image)</Label>
                <div className="flex items-start gap-4">
                  <div className="w-40 h-24 rounded-xl bg-secondary/50 border border-border/50 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {branding.ogImage ? (
                      <img src={branding.ogImage} alt="OG Image" className="w-full h-full object-cover" />
                    ) : (
                      <Image className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      ref={ogImageInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleOgImageUpload}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => ogImageInputRef.current?.click()}
                      disabled={uploadingOgImage}
                    >
                      {uploadingOgImage ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <Upload className="w-4 h-4 mr-2" />
                      )}
                      Upload OG Image
                    </Button>
                    <p className="text-xs text-muted-foreground mt-2">Recommended: 1200x630px for best display on social media</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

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
