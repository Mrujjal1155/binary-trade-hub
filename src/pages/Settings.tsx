import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Bell, Shield, Moon, Globe, HelpCircle, FileText, LogOut, MessageCircle, Volume2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Switch } from '@/components/ui/switch';
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import ContentDialog from '@/components/ContentDialog';
import { useSoundSettings } from '@/hooks/useSoundSettings';

const Settings: React.FC = () => {
  const { isAuthenticated, isLoading, user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { data: featureToggles } = useFeatureToggles();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const { soundEnabled, setSoundEnabled } = useSoundSettings();
  
  // Content dialog states
  const [helpCenterOpen, setHelpCenterOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleDarkModeToggle = (checked: boolean) => {
    setTheme(checked ? 'dark' : 'light');
    toast.success(checked ? 'Dark mode enabled' : 'Light mode enabled');
  };

  const handleNotificationToggle = (checked: boolean) => {
    setNotifications(checked);
    toast.success(checked ? 'Notifications enabled' : 'Notifications disabled');
  };

  const handleSoundToggle = (checked: boolean) => {
    setSoundEnabled(checked);
    toast.success(checked ? 'Sound effects enabled' : 'Sound effects disabled');
  };

  // Build settings sections based on admin feature toggles
  const accountItems = [
    { icon: User, label: 'Profile', action: () => navigate('/profile'), enabled: true },
    featureToggles?.notifications_enabled !== false && { icon: Bell, label: 'Notifications', toggle: true, value: notifications, onChange: handleNotificationToggle, enabled: true },
    featureToggles?.security_enabled !== false && { icon: Shield, label: 'Security', action: () => navigate('/security'), enabled: true },
    { icon: MessageCircle, label: 'Support Tickets', action: () => navigate('/support'), enabled: true },
  ].filter(Boolean);

  const preferenceItems = [
    featureToggles?.dark_mode_enabled !== false && { icon: Moon, label: 'Dark Mode', toggle: true, value: theme === 'dark', onChange: handleDarkModeToggle, enabled: true },
    { icon: Volume2, label: 'Sound Effects', toggle: true, value: soundEnabled, onChange: handleSoundToggle, enabled: true },
    featureToggles?.language_enabled !== false && { icon: Globe, label: 'Language', subtitle: 'English', action: () => toast.info('Language settings coming soon'), enabled: true },
  ].filter(Boolean);

  const supportItems = [
    featureToggles?.help_center_enabled !== false && { icon: HelpCircle, label: 'Help Center', action: () => setHelpCenterOpen(true), enabled: true },
    featureToggles?.terms_enabled !== false && { icon: FileText, label: 'Terms of Service', action: () => setTermsOpen(true), enabled: true },
    featureToggles?.privacy_enabled !== false && { icon: FileText, label: 'Privacy Policy', action: () => setPrivacyOpen(true), enabled: true },
  ].filter(Boolean);

  const settingsSections = [
    { title: 'Account', items: accountItems },
    { title: 'Preferences', items: preferenceItems },
    { title: 'Support', items: supportItems },
  ].filter(section => section.items.length > 0);

  const PageContent = () => (
    <div className="space-y-4">
      {/* Profile Section */}
      <div className="p-4 rounded-xl bg-card border border-border/50">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="text-xl font-bold text-primary">
              {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || '?'}
            </span>
          </div>
          <div>
            <p className="font-semibold text-foreground">{profile?.full_name || 'User'}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Settings Sections */}
      {settingsSections.map((section, index) => (
        <div key={index}>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-2">
            {section.title}
          </h3>
          <div className="rounded-xl bg-card border border-border/50 overflow-hidden">
            {section.items.map((item: any, itemIndex: number) => (
              <button
                key={itemIndex}
                onClick={item.toggle ? undefined : item.action}
                className={`w-full flex items-center justify-between px-4 py-3 hover:bg-secondary/30 transition-colors ${
                  itemIndex < section.items.length - 1 ? 'border-b border-border/30' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon className="w-5 h-5 text-muted-foreground" />
                  <span className="text-foreground">{item.label}</span>
                </div>
                {item.toggle ? (
                  <Switch checked={item.value} onCheckedChange={item.onChange} />
                ) : item.subtitle ? (
                  <span className="text-sm text-muted-foreground">{item.subtitle}</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Logout Button */}
      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive font-medium hover:bg-destructive/20 transition-colors"
      >
        <LogOut className="w-5 h-5" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Settings</h1>
        </div>
      </header>

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20">
        <div className="p-4">
          <PageContent />
        </div>
        <TradingBottomNav />
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground">Manage your preferences and account settings</p>
          </div>
          <div className="max-w-2xl">
            <PageContent />
          </div>
        </main>
      </div>

      {/* Content Dialogs */}
      <ContentDialog contentKey="help_center" open={helpCenterOpen} onOpenChange={setHelpCenterOpen} />
      <ContentDialog contentKey="terms_of_service" open={termsOpen} onOpenChange={setTermsOpen} />
      <ContentDialog contentKey="privacy_policy" open={privacyOpen} onOpenChange={setPrivacyOpen} />
    </div>
  );
};

export default Settings;
