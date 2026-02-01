import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Save, Loader2, Crown, Trophy, Medal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface LeaderboardSettings {
  is_pro_only: boolean;
  ranking_period: string;
  min_trades: number;
}

const defaultSettings: LeaderboardSettings = {
  is_pro_only: false,
  ranking_period: 'weekly',
  min_trades: 10,
};

// Mock leaderboard data
const mockLeaderboard = [
  { rank: 1, username: 'CryptoKing', profit: 15420.50, trades: 234, winRate: 68 },
  { rank: 2, username: 'TraderPro', profit: 12350.00, trades: 189, winRate: 65 },
  { rank: 3, username: 'BinaryMaster', profit: 9875.25, trades: 156, winRate: 62 },
  { rank: 4, username: 'WinStreak', profit: 8500.00, trades: 142, winRate: 59 },
  { rank: 5, username: 'ChartWizard', profit: 7200.75, trades: 128, winRate: 57 },
];

const AdminLeaderboard: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState<LeaderboardSettings>(defaultSettings);
  const queryClient = useQueryClient();

  const { data: dbSettings, isLoading } = useQuery({
    queryKey: ['admin-leaderboard-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'leaderboard_settings')
        .maybeSingle();

      if (error) throw error;
      if (!data?.value) return defaultSettings;
      return { ...defaultSettings, ...(data.value as Record<string, unknown>) } as LeaderboardSettings;
    },
  });

  useEffect(() => {
    if (dbSettings) {
      setSettings(dbSettings);
    }
  }, [dbSettings]);

  const saveMutation = useMutation({
    mutationFn: async (newSettings: LeaderboardSettings) => {
      const { data: existing } = await supabase
        .from('platform_settings')
        .select('id')
        .eq('key', 'leaderboard_settings')
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('platform_settings')
          .update({
            value: newSettings as any,
            updated_at: new Date().toISOString(),
          })
          .eq('key', 'leaderboard_settings');

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{
            key: 'leaderboard_settings',
            value: newSettings as any,
          }]);

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leaderboard-settings'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard-settings'] });
      toast.success('Leaderboard settings saved');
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

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-5 h-5 text-yellow-400" />;
      case 2: return <Trophy className="w-5 h-5 text-gray-400" />;
      case 3: return <Medal className="w-5 h-5 text-amber-600" />;
      default: return <span className="text-sm font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <h1 className="text-xl font-bold admin-gradient-text">Leaderboard Management</h1>
          <Button 
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="gap-2 admin-primary-btn"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Settings
          </Button>
        </header>
        
        <main className="p-4 lg:p-6 space-y-6">
          {/* Settings Card */}
          <div className="glass-card p-6 max-w-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <Crown className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Leaderboard Settings</h2>
                <p className="text-sm text-muted-foreground">Configure ranking rules and access</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/50">
                <div>
                  <p className="font-medium text-foreground">PRO Only Access</p>
                  <p className="text-sm text-muted-foreground">Restrict leaderboard to PRO users only</p>
                </div>
                <Switch
                  checked={settings.is_pro_only}
                  onCheckedChange={(checked) => setSettings({ ...settings, is_pro_only: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label>Ranking Period</Label>
                <Select
                  value={settings.ranking_period}
                  onValueChange={(value) => setSettings({ ...settings, ranking_period: value })}
                >
                  <SelectTrigger className="bg-secondary/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="all_time">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Minimum Trades to Qualify</Label>
                <Input
                  type="number"
                  value={settings.min_trades}
                  onChange={(e) => setSettings({ ...settings, min_trades: parseInt(e.target.value) || 0 })}
                  className="bg-secondary/50 border-border/50"
                  min="0"
                />
              </div>
            </div>
          </div>

          {/* Current Leaderboard Preview */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Current Leaderboard</h3>
              <Badge variant="outline">{settings.ranking_period.replace('_', ' ').toUpperCase()}</Badge>
            </div>

            <div className="space-y-2">
              {mockLeaderboard.map((user) => (
                <div 
                  key={user.rank}
                  className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 flex items-center justify-center">
                      {getRankIcon(user.rank)}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{user.username}</p>
                      <p className="text-xs text-muted-foreground">{user.trades} trades • {user.winRate}% win rate</p>
                    </div>
                  </div>
                  <p className="font-mono font-bold text-success">+${user.profit.toLocaleString()}</p>
                </div>
              ))}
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
              Save Settings
            </Button>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLeaderboard;
