import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Save, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

const AdminSettings: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState({
    platformName: 'BinaryTrader',
    defaultDemoBalance: 10000,
    minTradeAmount: 1,
    maxTradeAmount: 10000,
    maintenanceMode: false,
    allowNewRegistrations: true,
    requireEmailVerification: false,
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const handleSave = () => {
    toast.success('Settings saved successfully');
  };

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Header */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold text-foreground">Platform Settings</h1>
          </div>
          <Button variant="hero" className="gap-2" onClick={handleSave}>
            <Save className="w-4 h-4" />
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
                  onChange={(e) => setSettings({ ...settings, defaultDemoBalance: parseInt(e.target.value) })}
                  className="bg-secondary/50 border-border/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Min Trade Amount ($)</Label>
                  <Input
                    type="number"
                    value={settings.minTradeAmount}
                    onChange={(e) => setSettings({ ...settings, minTradeAmount: parseInt(e.target.value) })}
                    className="bg-secondary/50 border-border/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Trade Amount ($)</Label>
                  <Input
                    type="number"
                    value={settings.maxTradeAmount}
                    onChange={(e) => setSettings({ ...settings, maxTradeAmount: parseInt(e.target.value) })}
                    className="bg-secondary/50 border-border/50"
                  />
                </div>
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
        </main>
      </div>
    </div>
  );
};

export default AdminSettings;
