import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import { User, Bell, Shield, Moon, Globe, HelpCircle, FileText, LogOut, MessageCircle, Volume2, Star, Settings as SettingsIcon, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Switch } from '@/components/ui/switch';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import ContentDialog from '@/components/ContentDialog';
import { useSoundSettings } from '@/hooks/useSoundSettings';
import AccountLevelsDialog from '@/components/dashboard/AccountLevelsDialog';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';

const Settings: React.FC = () => {
  const { isAuthenticated, isLoading, user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { data: featureToggles } = useFeatureToggles();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const { soundEnabled, setSoundEnabled } = useSoundSettings();
  const { currentLevel } = useCurrentAccountLevel();
  
  const [helpCenterOpen, setHelpCenterOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [accountLevelsOpen, setAccountLevelsOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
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

  const accountItems = [
    { icon: User, label: 'Profile', action: () => navigate('/profile'), enabled: true },
    featureToggles?.notifications_enabled !== false && { icon: Bell, label: 'Notifications', toggle: true, value: notifications, onChange: handleNotificationToggle, enabled: true },
    featureToggles?.security_enabled !== false && { icon: Shield, label: 'Security', action: () => navigate('/security'), enabled: true },
    { icon: MessageCircle, label: 'Support Tickets', action: () => navigate('/support'), enabled: true },
  ].filter(Boolean);

  const preferenceItems = [
    { icon: Moon, label: 'Dark Mode', toggle: true, value: theme === 'dark', onChange: handleDarkModeToggle, enabled: true },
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

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Settings" description="Manage your preferences and account settings." path="/settings" noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />

      <div className={`transition-all duration-300 pt-16 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6 max-w-[800px] mx-auto">
          {/* Page Header */}
          <div>
            <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                <SettingsIcon className="w-4 h-4 text-primary" />
              </div>
              Settings
            </h1>
            <p className="text-sm text-muted-foreground mt-1 ml-10">Manage your preferences and account settings</p>
          </div>

          {/* Profile Card */}
          <div className="relative overflow-hidden rounded-2xl border border-border/15 bg-card/40 backdrop-blur-sm p-4 lg:p-5">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/8 to-transparent rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/15 overflow-hidden shadow-lg shadow-primary/5">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile?.full_name || ''} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xl font-bold text-primary">
                    {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || '?'}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">{profile?.full_name || 'User'}</p>
                <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
                {currentLevel && (
                  <button
                    onClick={() => setAccountLevelsOpen(true)}
                    className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full border transition-all active:scale-95 text-[10px] font-bold"
                    style={{ 
                      borderColor: currentLevel.color + '40',
                      background: currentLevel.color + '12',
                      color: currentLevel.color 
                    }}
                  >
                    <Star className="w-3 h-3" />
                    {currentLevel.name}
                    {currentLevel.bonus_percentage > 0 && ` +${currentLevel.bonus_percentage}%`}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Settings Sections */}
          {settingsSections.map((section, index) => (
            <div key={index}>
              <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-2">
                {section.title}
              </h3>
              <div className="rounded-2xl bg-card/40 backdrop-blur-sm border border-border/15 overflow-hidden">
                {section.items.map((item: any, itemIndex: number) => (
                  <button
                    key={itemIndex}
                    onClick={item.toggle ? undefined : item.action}
                    className={`w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/20 transition-colors ${
                      itemIndex < section.items.length - 1 ? 'border-b border-border/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-muted/20 flex items-center justify-center border border-border/10">
                        <item.icon className="w-[18px] h-[18px] text-foreground/60" />
                      </div>
                      <span className="text-sm font-medium text-foreground">{item.label}</span>
                    </div>
                    {item.toggle ? (
                      <Switch checked={item.value} onCheckedChange={item.onChange} />
                    ) : item.subtitle ? (
                      <span className="text-xs text-muted-foreground bg-muted/20 px-2.5 py-1 rounded-lg border border-border/10">{item.subtitle}</span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-destructive/5 border border-destructive/15 text-destructive font-medium hover:bg-destructive/10 transition-colors active:scale-[0.98]"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </main>
      </div>

      <ContentDialog contentKey="help_center" open={helpCenterOpen} onOpenChange={setHelpCenterOpen} />
      <ContentDialog contentKey="terms_of_service" open={termsOpen} onOpenChange={setTermsOpen} />
      <ContentDialog contentKey="privacy_policy" open={privacyOpen} onOpenChange={setPrivacyOpen} />
      <AccountLevelsDialog open={accountLevelsOpen} onOpenChange={setAccountLevelsOpen} />
    </div>
  );
};

export default Settings;
