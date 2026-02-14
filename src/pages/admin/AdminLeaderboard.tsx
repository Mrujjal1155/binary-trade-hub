import React, { useState, useEffect } from 'react';
import { countries } from '@/data/countries';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Save, Loader2, Crown, Trophy, Medal, Plus, Trash2, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  useAdminLeaderboard,
  useAddLeaderboardEntry,
  useUpdateLeaderboardEntry,
  useDeleteLeaderboardEntry,
  LeaderboardEntry,
} from '@/hooks/useLeaderboard';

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

const AdminLeaderboard: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState<LeaderboardSettings>(defaultSettings);
  const [addOpen, setAddOpen] = useState(false);
  const [editEntry, setEditEntry] = useState<LeaderboardEntry | null>(null);
  const [filterPeriod, setFilterPeriod] = useState('all');
  const queryClient = useQueryClient();

  // Form state
  const [formUsername, setFormUsername] = useState('');
  const [formInitials, setFormInitials] = useState('');
  const [formAvatarUrl, setFormAvatarUrl] = useState('');
  const [formProfit, setFormProfit] = useState('0');
  const [formTrades, setFormTrades] = useState('0');
  const [formWinRate, setFormWinRate] = useState('0');
  const [formPeriod, setFormPeriod] = useState('daily');
  const [formActive, setFormActive] = useState(true);
  const [formCountryCode, setFormCountryCode] = useState('');
  const [formCopyTrades, setFormCopyTrades] = useState('0');

  const { data: entries = [], isLoading: entriesLoading } = useAdminLeaderboard();
  const addMutation = useAddLeaderboardEntry();
  const updateMutation = useUpdateLeaderboardEntry();
  const deleteMutation = useDeleteLeaderboardEntry();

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
    if (dbSettings) setSettings(dbSettings);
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
          .update({ value: newSettings as any, updated_at: new Date().toISOString() })
          .eq('key', 'leaderboard_settings');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('platform_settings')
          .insert([{ key: 'leaderboard_settings', value: newSettings as any }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-leaderboard-settings'] });
      queryClient.invalidateQueries({ queryKey: ['leaderboard-settings'] });
      toast.success('Settings saved');
    },
    onError: () => toast.error('Failed to save settings'),
  });

  if (!isAuthenticated || !isAdmin) return <Navigate to="/admin/login" />;

  const resetForm = () => {
    setFormUsername('');
    setFormInitials('');
    setFormAvatarUrl('');
    setFormProfit('0');
    setFormTrades('0');
    setFormCopyTrades('0');
    setFormWinRate('0');
    setFormPeriod('daily');
    setFormActive(true);
    setFormCountryCode('');
    setEditEntry(null);
  };

  const openEditDialog = (entry: LeaderboardEntry) => {
    setEditEntry(entry);
    setFormUsername(entry.username);
    setFormInitials(entry.avatar_initials);
    setFormAvatarUrl(entry.avatar_url || '');
    setFormProfit(String(entry.profit));
    setFormTrades(String(entry.trades_count));
    setFormCopyTrades(String((entry as any).copy_trades_count ?? 0));
    setFormWinRate(String(entry.win_rate));
    setFormPeriod(entry.period);
    setFormActive(entry.is_active);
    setFormCountryCode(entry.country_code || '');
    setAddOpen(true);
  };

  const handleSubmit = () => {
    if (!formUsername.trim()) {
      toast.error('Username is required');
      return;
    }
    const initials = formInitials || formUsername.slice(0, 2).toUpperCase();

    if (editEntry) {
      updateMutation.mutate({
        id: editEntry.id,
        username: formUsername,
        avatar_initials: initials,
        avatar_url: formAvatarUrl || null,
        profit: parseFloat(formProfit) || 0,
        trades_count: parseInt(formTrades) || 0,
        win_rate: parseFloat(formWinRate) || 0,
        period: formPeriod,
        is_active: formActive,
        country_code: formCountryCode || null,
        copy_trades: parseInt(formCopyTrades) || 0,
      } as any, {
        onSuccess: () => {
          toast.success('Entry updated');
          setAddOpen(false);
          resetForm();
        },
        onError: () => toast.error('Failed to update'),
      });
    } else {
      addMutation.mutate({
        user_id: null,
        username: formUsername,
        avatar_initials: initials,
        avatar_url: formAvatarUrl || null,
        profit: parseFloat(formProfit) || 0,
        trades_count: parseInt(formTrades) || 0,
        win_rate: parseFloat(formWinRate) || 0,
        is_default: true,
        period: formPeriod,
        is_active: formActive,
        country_code: formCountryCode || null,
        regular_trades: parseInt(formTrades) || 0,
        copy_trades: 0,
      }, {
        onSuccess: () => {
          toast.success('Entry added');
          setAddOpen(false);
          resetForm();
        },
        onError: () => toast.error('Failed to add'),
      });
    }
  };

  const filteredEntries = filterPeriod === 'all' ? entries : entries.filter(e => e.period === filterPeriod);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-4 h-4 text-yellow-400" />;
      case 2: return <Trophy className="w-4 h-4 text-gray-400" />;
      case 3: return <Medal className="w-4 h-4 text-amber-600" />;
      default: return <span className="text-xs font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <h1 className="text-xl font-bold admin-gradient-text">Leaderboard Management</h1>
          <Button onClick={() => saveMutation.mutate(settings)} disabled={saveMutation.isPending} className="gap-2 admin-primary-btn">
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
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
                <h2 className="text-lg font-semibold text-foreground">Settings</h2>
                <p className="text-sm text-muted-foreground">Configure ranking rules</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/30 border border-border/50">
                <div>
                  <p className="font-medium text-foreground">PRO Only Access</p>
                  <p className="text-sm text-muted-foreground">Restrict to PRO users</p>
                </div>
                <Switch checked={settings.is_pro_only} onCheckedChange={(checked) => setSettings({ ...settings, is_pro_only: checked })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Default Period</Label>
                  <Select value={settings.ranking_period} onValueChange={(v) => setSettings({ ...settings, ranking_period: v })}>
                    <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="all_time">All Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Min Trades to Qualify</Label>
                  <Input type="number" value={settings.min_trades} onChange={(e) => setSettings({ ...settings, min_trades: parseInt(e.target.value) || 0 })} className="bg-secondary/50" min="0" />
                </div>
              </div>
            </div>
          </div>

          {/* Leaderboard Entries */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <h3 className="text-lg font-semibold text-foreground">Leaderboard Entries</h3>
              <div className="flex items-center gap-2">
                <Select value={filterPeriod} onValueChange={setFilterPeriod}>
                  <SelectTrigger className="w-32 bg-secondary/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Periods</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="all_time">All Time</SelectItem>
                  </SelectContent>
                </Select>
                <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
                  <DialogTrigger asChild>
                    <Button className="gap-1" size="sm"><Plus className="w-4 h-4" /> Add Entry</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editEntry ? 'Edit' : 'Add'} Leaderboard Entry</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label>Username*</Label>
                          <Input value={formUsername} onChange={(e) => setFormUsername(e.target.value)} placeholder="TraderPro" />
                        </div>
                        <div className="space-y-1">
                          <Label>Initials</Label>
                          <Input value={formInitials} onChange={(e) => setFormInitials(e.target.value)} placeholder="TP" maxLength={2} />
                        </div>
                        <div className="space-y-1">
                          <Label>Country</Label>
                          <Select value={formCountryCode} onValueChange={setFormCountryCode}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select country">
                                {formCountryCode && (
                                  <span className="flex items-center gap-2">
                                    <img src={`https://flagcdn.com/w40/${formCountryCode}.png`} alt="" className="w-4 h-3 object-cover rounded-sm" />
                                    {countries.find(c => c.code === formCountryCode)?.name || formCountryCode.toUpperCase()}
                                  </span>
                                )}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {countries.map(c => (
                                <SelectItem key={c.code} value={c.code}>
                                  <span className="flex items-center gap-2">
                                    <img src={`https://flagcdn.com/w40/${c.code}.png`} alt={c.name} className="w-4 h-3 object-cover rounded-sm" />
                                    {c.name}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label>Avatar URL (image link)</Label>
                        <Input value={formAvatarUrl} onChange={(e) => setFormAvatarUrl(e.target.value)} placeholder="https://example.com/avatar.jpg" />
                        {formAvatarUrl && (
                          <div className="flex items-center gap-2 mt-1">
                            <img src={formAvatarUrl} alt="Preview" className="w-8 h-8 rounded-full object-cover border border-border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                            <span className="text-xs text-muted-foreground">Preview</span>
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <Label>Profit ($)</Label>
                          <Input type="number" value={formProfit} onChange={(e) => setFormProfit(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Trades</Label>
                          <Input type="number" value={formTrades} onChange={(e) => setFormTrades(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Copy Trades</Label>
                          <Input type="number" value={formCopyTrades} onChange={(e) => setFormCopyTrades(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Win Rate %</Label>
                          <Input type="number" value={formWinRate} onChange={(e) => setFormWinRate(e.target.value)} max="100" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label>Period</Label>
                          <Select value={formPeriod} onValueChange={setFormPeriod}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="daily">Daily</SelectItem>
                              <SelectItem value="weekly">Weekly</SelectItem>
                              <SelectItem value="monthly">Monthly</SelectItem>
                              <SelectItem value="all_time">All Time</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex items-end pb-1">
                          <div className="flex items-center gap-2">
                            <Switch checked={formActive} onCheckedChange={setFormActive} />
                            <Label>Active</Label>
                          </div>
                        </div>
                      </div>
                      <Button onClick={handleSubmit} className="w-full" disabled={addMutation.isPending || updateMutation.isPending}>
                        {(addMutation.isPending || updateMutation.isPending) ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                        {editEntry ? 'Update' : 'Add'} Entry
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {entriesLoading ? (
              <p className="text-muted-foreground text-center py-8">Loading...</p>
            ) : filteredEntries.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No entries yet. Add default traders above.</p>
            ) : (
              <div className="space-y-2">
                {filteredEntries.map((entry, index) => (
                  <div key={entry.id} className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border/50">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 flex items-center justify-center">{getRankIcon(index + 1)}</div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-foreground text-sm">{entry.username}</p>
                          {entry.is_default && <Badge variant="outline" className="text-[10px] px-1 py-0">Default</Badge>}
                          {!entry.is_active && <Badge variant="destructive" className="text-[10px] px-1 py-0">Inactive</Badge>}
                          <Badge variant="secondary" className="text-[10px] px-1 py-0">{entry.period}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{entry.trades_count} trades • {entry.win_rate}% win</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-mono font-bold text-success text-sm">+${entry.profit.toLocaleString()}</p>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditDialog(entry)}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={() => {
                          if (confirm('Delete this entry?')) {
                            deleteMutation.mutate(entry.id, {
                              onSuccess: () => toast.success('Deleted'),
                              onError: () => toast.error('Failed to delete'),
                            });
                          }
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Save */}
          <div className="lg:hidden">
            <Button className="w-full gap-2" onClick={() => saveMutation.mutate(settings)} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Settings
            </Button>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLeaderboard;
