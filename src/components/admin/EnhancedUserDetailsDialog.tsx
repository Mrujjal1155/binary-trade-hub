import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  User, Mail, Calendar, Shield, Wallet, Phone, Globe,
  DollarSign, TrendingUp, TrendingDown, Save, Loader2,
  UserCheck, UserX, Ban, History, ArrowDownLeft, ArrowUpRight,
  Clock, CheckCircle, XCircle, AlertTriangle, RefreshCw, LogIn
} from 'lucide-react';
import { AdminUser, useUpdateUserBalance, useToggleUserBlock } from '@/hooks/useAdminData';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { countries } from '@/data/countries';

interface UserStats {
  totalDeposits: number;
  totalWithdrawals: number;
  totalTrades: number;
  wonTrades: number;
  lostTrades: number;
  lastLogin?: string;
}

interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  status: string;
  created_at: string;
}

interface Trade {
  id: string;
  market_symbol: string;
  amount: number;
  direction: string;
  status: string;
  profit?: number;
  created_at: string;
}

interface EnhancedUserDetailsDialogProps {
  user: AdminUser | null;
  onClose: () => void;
}

const VerificationToggle: React.FC<{
  label: string;
  isVerified: boolean;
  onToggle: (val: boolean) => Promise<void>;
}> = ({ label, isVerified, onToggle }) => {
  const [loading, setLoading] = React.useState(false);
  const [checked, setChecked] = React.useState(isVerified);

  React.useEffect(() => { setChecked(isVerified); }, [isVerified]);

  const handleToggle = async () => {
    setLoading(true);
    const newVal = !checked;
    try {
      await onToggle(newVal);
      setChecked(newVal);
    } catch (e) {
      console.error('Toggle failed:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 p-3 rounded-lg bg-background/50">
      <span className="text-xs text-muted-foreground font-medium">{label}</span>
      <Button
        size="sm"
        variant={checked ? 'default' : 'destructive'}
        className="w-full text-xs h-8 gap-1"
        disabled={loading}
        onClick={handleToggle}
      >
        {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : checked ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
        {checked ? 'Verified' : 'Unverified'}
      </Button>
    </div>
  );
};

const EnhancedUserDetailsDialog: React.FC<EnhancedUserDetailsDialogProps> = ({ user, onClose }) => {
  const queryClient = useQueryClient();
  const [demoBalance, setDemoBalance] = useState('0');
  const [realBalance, setRealBalance] = useState('0');
  const [countryCode, setCountryCode] = useState('');
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [impersonating, setImpersonating] = useState(false);
  const [savingCountry, setSavingCountry] = useState(false);
  
  const updateBalance = useUpdateUserBalance();
  const toggleBlock = useToggleUserBlock();

  useEffect(() => {
    if (user) {
      setDemoBalance(user.wallet?.demo_balance?.toString() || '0');
      setRealBalance(user.wallet?.real_balance?.toString() || '0');
      setCountryCode(user.country_code || '');
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Fetch transactions
      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      // Fetch trades
      const { data: tradeData } = await supabase
        .from('trades')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      // Calculate stats
      const { data: allTrades } = await supabase
        .from('trades')
        .select('status, amount, profit')
        .eq('user_id', user.id);

      const { data: allTx } = await supabase
        .from('transactions')
        .select('type, amount, status')
        .eq('user_id', user.id)
        .eq('status', 'approved');

      const stats: UserStats = {
        totalDeposits: allTx?.filter(t => t.type === 'deposit').reduce((sum, t) => sum + t.amount, 0) || 0,
        totalWithdrawals: allTx?.filter(t => t.type === 'withdrawal').reduce((sum, t) => sum + t.amount, 0) || 0,
        totalTrades: allTrades?.length || 0,
        wonTrades: allTrades?.filter(t => t.status === 'won').length || 0,
        lostTrades: allTrades?.filter(t => t.status === 'lost').length || 0,
      };

      setUserStats(stats);
      setTransactions(txData || []);
      setTrades(tradeData || []);
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  const handleSaveBalance = async () => {
    await updateBalance.mutateAsync({
      userId: user.id,
      demoBalance: parseFloat(demoBalance),
      realBalance: parseFloat(realBalance),
    });
  };

  const handleResetDemo = async () => {
    await updateBalance.mutateAsync({
      userId: user.id,
      demoBalance: 10000,
    });
    setDemoBalance('10000');
    toast.success('Demo balance reset to $10,000');
  };

  const handleToggleBlock = async () => {
    await toggleBlock.mutateAsync({
      userId: user.id,
      isBlocked: !user.is_blocked,
    });
    onClose();
  };

  const handleImpersonate = async () => {
    if (!user) return;
    setImpersonating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Admin session not found');
        setImpersonating(false);
        return;
      }

      const response = await supabase.functions.invoke('admin-impersonate', {
        body: { target_user_id: user.id },
      });

      console.log('Impersonate response:', response);

      const responseData = response.data;

      if (response.error || !responseData?.access_token) {
        toast.error(responseData?.error || response.error?.message || 'Failed to impersonate user');
        setImpersonating(false);
        return;
      }

      // Save impersonation info before switching session
      const adminEmail = (await supabase.auth.getUser()).data.user?.email || 'admin';
      
      // Set the new session
      const { error: setError } = await supabase.auth.setSession({
        access_token: responseData.access_token,
        refresh_token: responseData.refresh_token,
      });

      if (setError) {
        console.error('Set session error:', setError);
        toast.error('Failed to set session: ' + setError.message);
        setImpersonating(false);
        return;
      }

      // Store impersonation data in sessionStorage
      sessionStorage.setItem('admin_impersonation', JSON.stringify({
        adminEmail,
        targetUserName: user.full_name || user.email,
      }));

      toast.success(`Logged in as ${user.full_name || user.email}`);
      onClose();
      window.location.href = '/dashboard';
    } catch (error: any) {
      console.error('Impersonate error:', error);
      toast.error('Failed to login as user: ' + (error?.message || 'Unknown error'));
    } finally {
      setImpersonating(false);
    }
  };

  const getKycBadge = (status: string | null) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-success/10 text-success border-success/20">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-warning/10 text-warning border-warning/20">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Rejected</Badge>;
      default:
        return <Badge variant="secondary">None</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
      case 'won':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'rejected':
      case 'lost':
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4 text-warning" />;
    }
  };

  const winRate = userStats && userStats.totalTrades > 0 
    ? ((userStats.wonTrades / userStats.totalTrades) * 100).toFixed(1)
    : '0';

  return (
    <Dialog open={!!user} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-xl font-bold text-primary">
                {user.full_name?.charAt(0) || user.email?.charAt(0) || '?'}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-lg font-bold">{user.full_name || 'Unknown User'}</p>
              <p className="text-sm text-muted-foreground font-normal">{user.email}</p>
            </div>
            <div className="flex items-center gap-2">
              {user.is_blocked ? (
                <Badge variant="destructive" className="gap-1">
                  <Ban className="w-3 h-3" />
                  Blocked
                </Badge>
              ) : (
                <Badge className="bg-success/10 text-success border-success/20 gap-1">
                  <UserCheck className="w-3 h-3" />
                  Active
                </Badge>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="info" className="mt-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="info" className="text-xs sm:text-sm">Info</TabsTrigger>
            <TabsTrigger value="financial" className="text-xs sm:text-sm">Financial</TabsTrigger>
            <TabsTrigger value="trades" className="text-xs sm:text-sm">Trades</TabsTrigger>
            <TabsTrigger value="transactions" className="text-xs sm:text-sm">Transactions</TabsTrigger>
            <TabsTrigger value="actions" className="text-xs sm:text-sm">Actions</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[60vh] mt-4 pr-4">
            {/* User Information Tab */}
            <TabsContent value="info" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Full Name</span>
                  </div>
                  <p className="font-medium">{user.full_name || 'Not provided'}</p>
                </div>

                <div className="p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Email</span>
                  </div>
                  <p className="font-medium">{user.email || 'N/A'}</p>
                </div>

                <div className="p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Phone</span>
                  </div>
                  <p className="font-medium text-muted-foreground">Not provided</p>
                </div>

                <div className="p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Country</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={countryCode} onValueChange={async (value) => {
                      setCountryCode(value);
                      setSavingCountry(true);
                      try {
                        const { error } = await supabase
                          .from('profiles')
                          .update({ country_code: value })
                          .eq('id', user.id);
                        if (error) throw error;
                        toast.success('Country updated');
                      } catch (err: any) {
                        toast.error('Failed to update country');
                      } finally {
                        setSavingCountry(false);
                      }
                    }}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select country">
                          {countryCode && (
                            <div className="flex items-center gap-2">
                              <img src={`https://flagcdn.com/w20/${countryCode.toLowerCase()}.png`} alt="" className="w-5 h-3.5 object-cover rounded-sm" />
                              {countries.find(c => c.code === countryCode)?.name || countryCode}
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {countries.map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            <div className="flex items-center gap-2">
                              <img src={`https://flagcdn.com/w20/${country.code}.png`} alt="" className="w-5 h-3.5 object-cover rounded-sm" />
                              {country.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {savingCountry && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Registration Date</span>
                  </div>
                  <p className="font-medium">
                    {user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'N/A'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Last Login</span>
                  </div>
                  <p className="font-medium text-muted-foreground">Not tracked</p>
                </div>
              </div>

              {/* Verification Controls */}
              <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold mb-4 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  Verification Controls
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <VerificationToggle
                    label="Email Verification"
                    isVerified={!!user.email_verified}
                    onToggle={async (val) => {
                      const { error } = await supabase.from('profiles').update({ email_verified: val }).eq('id', user.id);
                      if (error) { console.error('Email verify error:', error); toast.error('Failed to update email verification'); throw error; }
                      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                      toast.success(`Email verification ${val ? 'enabled' : 'disabled'}`);
                    }}
                  />
                  <VerificationToggle
                    label="Mobile Verification"
                    isVerified={!!user.phone_verified}
                    onToggle={async (val) => {
                      const { error } = await supabase.from('profiles').update({ phone_verified: val }).eq('id', user.id);
                      if (error) { console.error('Mobile verify error:', error); toast.error('Failed to update mobile verification'); throw error; }
                      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                      toast.success(`Mobile verification ${val ? 'enabled' : 'disabled'}`);
                    }}
                  />
                  <VerificationToggle
                    label="2FA Verification"
                    isVerified={!!user.two_fa_enabled}
                    onToggle={async (val) => {
                      const { error } = await supabase.from('profiles').update({ two_fa_enabled: val }).eq('id', user.id);
                      if (error) { console.error('2FA verify error:', error); toast.error('Failed to update 2FA'); throw error; }
                      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                      toast.success(`2FA ${val ? 'enabled' : 'disabled'}`);
                    }}
                  />
                  <div className="flex flex-col items-center gap-2 p-3 rounded-lg bg-background/50">
                    <span className="text-xs text-muted-foreground font-medium">KYC</span>
                    <Select
                      value={user.kyc_status || 'none'}
                      onValueChange={async (val) => {
                        const { error } = await supabase.from('profiles').update({ kyc_status: val as any }).eq('id', user.id);
                        if (error) { toast.error('Failed to update KYC'); return; }
                        queryClient.invalidateQueries({ queryKey: ['admin-users'] });
                        toast.success(`KYC status updated to ${val}`);
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="verified">Verified</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">User ID</span>
                </div>
                <p className="font-mono text-xs text-muted-foreground break-all">{user.id}</p>
              </div>
            </TabsContent>

            {/* Financial Tab */}
            <TabsContent value="financial" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-success/5 border border-success/20">
                  <div className="flex items-center gap-2 mb-3">
                    <DollarSign className="w-5 h-5 text-success" />
                    <span className="text-sm text-muted-foreground">Real Balance</span>
                  </div>
                  <p className="text-2xl font-bold text-success">
                    ${(user.wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Demo Balance</span>
                  </div>
                  <p className="text-2xl font-bold text-primary">
                    ${(user.wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg bg-secondary/50 text-center">
                    <ArrowDownLeft className="w-6 h-6 text-success mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">Total Deposits</p>
                    <p className="text-lg font-bold">${userStats?.totalDeposits?.toLocaleString() || 0}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-secondary/50 text-center">
                    <ArrowUpRight className="w-6 h-6 text-destructive mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">Total Withdrawals</p>
                    <p className="text-lg font-bold">${userStats?.totalWithdrawals?.toLocaleString() || 0}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-secondary/50 text-center">
                    <History className="w-6 h-6 text-primary mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">Total Trades</p>
                    <p className="text-lg font-bold">{userStats?.totalTrades || 0}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-secondary/50 text-center">
                    <TrendingUp className="w-6 h-6 text-warning mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">Win Rate</p>
                    <p className="text-lg font-bold">{winRate}%</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-success/10 text-center">
                  <TrendingUp className="w-6 h-6 text-success mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Won Trades</p>
                  <p className="text-xl font-bold text-success">{userStats?.wonTrades || 0}</p>
                </div>
                <div className="p-4 rounded-lg bg-destructive/10 text-center">
                  <TrendingDown className="w-6 h-6 text-destructive mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Lost Trades</p>
                  <p className="text-xl font-bold text-destructive">{userStats?.lostTrades || 0}</p>
                </div>
              </div>

              {/* Balance Adjustment */}
              <div className="p-4 rounded-lg bg-secondary/50 space-y-4">
                <h4 className="font-semibold">Adjust Balances</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Demo Balance ($)</Label>
                    <Input
                      type="number"
                      value={demoBalance}
                      onChange={(e) => setDemoBalance(e.target.value)}
                      className="bg-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Real Balance ($)</Label>
                    <Input
                      type="number"
                      value={realBalance}
                      onChange={(e) => setRealBalance(e.target.value)}
                      className="bg-background"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button 
                    onClick={handleSaveBalance}
                    disabled={updateBalance.isPending}
                    className="flex-1 gap-2"
                  >
                    {updateBalance.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Save Changes
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={handleResetDemo}
                    disabled={updateBalance.isPending}
                    className="gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Reset Demo
                  </Button>
                </div>
              </div>
            </TabsContent>

            {/* Trades Tab */}
            <TabsContent value="trades" className="space-y-4">
              <h4 className="font-semibold">Recent Trades</h4>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : trades.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No trades found
                </div>
              ) : (
                <div className="space-y-2">
                  {trades.map((trade) => (
                    <div key={trade.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          trade.direction === 'call' ? 'bg-success/10' : 'bg-destructive/10'
                        }`}>
                          {trade.direction === 'call' 
                            ? <TrendingUp className="w-5 h-5 text-success" />
                            : <TrendingDown className="w-5 h-5 text-destructive" />
                          }
                        </div>
                        <div>
                          <p className="font-medium text-sm">{trade.market_symbol}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(trade.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold font-mono">${trade.amount}</p>
                        <div className="flex items-center gap-1 justify-end">
                          {getStatusIcon(trade.status)}
                          <span className={`text-xs capitalize ${
                            trade.status === 'won' ? 'text-success' : 
                            trade.status === 'lost' ? 'text-destructive' : 'text-warning'
                          }`}>
                            {trade.status} {trade.profit ? `+$${trade.profit.toFixed(2)}` : ''}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Transactions Tab */}
            <TabsContent value="transactions" className="space-y-4">
              <h4 className="font-semibold">Recent Transactions</h4>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No transactions found
                </div>
              ) : (
                <div className="space-y-2">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          tx.type === 'deposit' ? 'bg-success/10' : 'bg-destructive/10'
                        }`}>
                          {tx.type === 'deposit' 
                            ? <ArrowDownLeft className="w-5 h-5 text-success" />
                            : <ArrowUpRight className="w-5 h-5 text-destructive" />
                          }
                        </div>
                        <div>
                          <p className="font-medium text-sm capitalize">{tx.type}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(tx.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold font-mono ${
                          tx.type === 'deposit' ? 'text-success' : ''
                        }`}>
                          {tx.type === 'deposit' ? '+' : '-'}${tx.amount.toFixed(2)}
                        </p>
                        <div className="flex items-center gap-1 justify-end">
                          {getStatusIcon(tx.status)}
                          <span className="text-xs capitalize text-muted-foreground">{tx.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Actions Tab */}
            <TabsContent value="actions" className="space-y-4">
              <div className="p-4 rounded-lg bg-secondary/50">
                <h4 className="font-semibold mb-4">Account Actions</h4>
                
                <div className="space-y-3">
                  <Button
                    variant="outline"
                    onClick={handleImpersonate}
                    disabled={impersonating}
                    className="w-full gap-2"
                  >
                    {impersonating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <LogIn className="w-4 h-4" />
                    )}
                    {impersonating ? 'Logging in...' : 'Login as This User'}
                  </Button>

                  <Button
                    variant={user.is_blocked ? 'default' : 'destructive'}
                    onClick={handleToggleBlock}
                    disabled={toggleBlock.isPending}
                    className="w-full gap-2"
                  >
                    {toggleBlock.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : user.is_blocked ? (
                      <UserCheck className="w-4 h-4" />
                    ) : (
                      <UserX className="w-4 h-4" />
                    )}
                    {user.is_blocked ? 'Unblock User' : 'Block User'}
                  </Button>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-start gap-2">
                  <LogIn className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    "Login as This User" will log you out of the admin panel and sign you in as this user. You'll need to log back in as admin afterwards.
                  </p>
                </div>
              </div>

              {user.is_blocked && (
                <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground">
                      This user is currently blocked and cannot access their account or trade.
                    </p>
                  </div>
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default EnhancedUserDetailsDialog;
