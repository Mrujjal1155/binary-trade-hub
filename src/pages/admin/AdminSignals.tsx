import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, Trash2, Loader2, Zap, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTrading } from '@/contexts/TradingContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface Signal {
  id: string;
  asset_symbol: string;
  direction: 'call' | 'put';
  confidence: number;
  expiry_minutes: number;
  is_active: boolean;
  is_pro_only: boolean;
  expires_at: string;
  created_at: string;
}

const AdminSignals: React.FC = () => {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const { markets } = useTrading();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const [newSignal, setNewSignal] = useState({
    asset_symbol: '',
    direction: 'call' as 'call' | 'put',
    confidence: 75,
    expiry_minutes: 5,
    is_pro_only: false,
    duration_minutes: 30,
  });

  const { data: signals, isLoading } = useQuery({
    queryKey: ['admin-signals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Signal[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (signal: typeof newSignal) => {
      const expiresAt = new Date(Date.now() + signal.duration_minutes * 60 * 1000);
      
      const { error } = await supabase
        .from('signals')
        .insert({
          asset_symbol: signal.asset_symbol,
          direction: signal.direction,
          confidence: signal.confidence,
          expiry_minutes: signal.expiry_minutes,
          is_pro_only: signal.is_pro_only,
          expires_at: expiresAt.toISOString(),
          created_by: user?.id,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-signals'] });
      queryClient.invalidateQueries({ queryKey: ['signals'] });
      toast.success('Signal created successfully');
      setIsDialogOpen(false);
      setNewSignal({
        asset_symbol: '',
        direction: 'call',
        confidence: 75,
        expiry_minutes: 5,
        is_pro_only: false,
        duration_minutes: 30,
      });
    },
    onError: (error) => {
      console.error('Error creating signal:', error);
      toast.error('Failed to create signal');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('signals')
        .update({ is_active })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-signals'] });
      queryClient.invalidateQueries({ queryKey: ['signals'] });
      toast.success('Signal updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('signals')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-signals'] });
      queryClient.invalidateQueries({ queryKey: ['signals'] });
      toast.success('Signal deleted');
    },
  });

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const isExpired = (expiresAt: string) => new Date(expiresAt) < new Date();

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <h1 className="text-xl font-bold admin-gradient-text">Signals Management</h1>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 admin-primary-btn">
                <Plus className="w-4 h-4" />
                Create Signal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Signal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Asset</Label>
                  <Select
                    value={newSignal.asset_symbol}
                    onValueChange={(value) => setNewSignal({ ...newSignal, asset_symbol: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select asset" />
                    </SelectTrigger>
                    <SelectContent>
                      {markets.map((market) => (
                        <SelectItem key={market.id} value={market.symbol}>
                          {market.symbol}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Direction</Label>
                  <Select
                    value={newSignal.direction}
                    onValueChange={(value: 'call' | 'put') => setNewSignal({ ...newSignal, direction: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="call">Call (Buy)</SelectItem>
                      <SelectItem value="put">Put (Sell)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Confidence (%)</Label>
                    <Input
                      type="number"
                      value={newSignal.confidence}
                      onChange={(e) => setNewSignal({ ...newSignal, confidence: parseInt(e.target.value) || 0 })}
                      min="0"
                      max="100"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Trade Expiry (min)</Label>
                    <Input
                      type="number"
                      value={newSignal.expiry_minutes}
                      onChange={(e) => setNewSignal({ ...newSignal, expiry_minutes: parseInt(e.target.value) || 1 })}
                      min="1"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Signal Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={newSignal.duration_minutes}
                    onChange={(e) => setNewSignal({ ...newSignal, duration_minutes: parseInt(e.target.value) || 1 })}
                    min="1"
                  />
                  <p className="text-xs text-muted-foreground">How long the signal will be visible to users</p>
                </div>

                <div className="flex items-center justify-between">
                  <Label>PRO Only</Label>
                  <Switch
                    checked={newSignal.is_pro_only}
                    onCheckedChange={(checked) => setNewSignal({ ...newSignal, is_pro_only: checked })}
                  />
                </div>

                <Button 
                  className="w-full" 
                  onClick={() => createMutation.mutate(newSignal)}
                  disabled={!newSignal.asset_symbol || createMutation.isPending}
                >
                  {createMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Zap className="w-4 h-4 mr-2" />
                  )}
                  Create Signal
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </header>
        
        <main className="p-4 lg:p-6">
          {/* Mobile Create Button */}
          <div className="lg:hidden mb-4">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full gap-2">
                  <Plus className="w-4 h-4" />
                  Create Signal
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>

          {/* Signals List */}
          <div className="space-y-3">
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
              </div>
            ) : signals && signals.length > 0 ? (
              signals.map((signal) => (
                <div 
                  key={signal.id}
                  className={`p-4 rounded-xl bg-card border ${isExpired(signal.expires_at) ? 'border-border/30 opacity-50' : 'border-border/50'}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        signal.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                      }`}>
                        {signal.direction === 'call' ? (
                          <TrendingUp className="w-5 h-5 text-success" />
                        ) : (
                          <TrendingDown className="w-5 h-5 text-destructive" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{signal.asset_symbol}</p>
                        <p className={`text-sm ${signal.direction === 'call' ? 'text-success' : 'text-destructive'}`}>
                          {signal.direction === 'call' ? 'CALL' : 'PUT'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {signal.is_pro_only && (
                        <Badge variant="outline">PRO</Badge>
                      )}
                      <Badge variant={isExpired(signal.expires_at) ? 'secondary' : signal.is_active ? 'default' : 'outline'}>
                        {isExpired(signal.expires_at) ? 'Expired' : signal.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                    <span>Confidence: {signal.confidence}%</span>
                    <span>{signal.expiry_minutes} min expiry</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(signal.expires_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Active:</span>
                      <Switch
                        checked={signal.is_active}
                        onCheckedChange={(checked) => toggleMutation.mutate({ id: signal.id, is_active: checked })}
                        disabled={isExpired(signal.expires_at)}
                      />
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteMutation.mutate(signal.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-foreground">No Signals Created</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Create trading signals for your users
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminSignals;
