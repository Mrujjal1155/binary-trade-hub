import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import DashboardSidebar from '@/components/dashboard/DashboardSidebar';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import MobileBottomNav from '@/components/mobile/MobileBottomNav';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Wallet, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Copy,
  AlertTriangle,
  Bitcoin
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  wallet_address?: string;
  network?: string;
  admin_note?: string;
  created_at: string;
  processed_at?: string;
}

const WalletPage: React.FC = () => {
  const { isAuthenticated, isAdmin, wallet, user, isLoading, refreshWallet } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [depositAmount, setDepositAmount] = useState('100');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [network, setNetwork] = useState('TRC20');
  const [submitting, setSubmitting] = useState(false);

  // Platform wallet addresses (demo)
  const platformWallets = {
    TRC20: 'TQza1234567890abcdefghijklmnopqrst',
    ERC20: '0x1234567890abcdefABCDEF1234567890abcdef12',
  };

  useEffect(() => {
    if (user) {
      fetchTransactions();
    }
  }, [user]);

  const fetchTransactions = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoadingTx(false);
    }
  };

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount < 10) {
      toast.error('Minimum deposit is $10');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('transactions')
        .insert({
          user_id: user?.id,
          type: 'deposit',
          amount,
          status: 'pending',
          network,
        });

      if (error) throw error;
      
      toast.success('Deposit request submitted! Please send crypto to the address shown.');
      await fetchTransactions();
    } catch (error) {
      toast.error('Failed to submit deposit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount < 10) {
      toast.error('Minimum withdrawal is $10');
      return;
    }

    if (!withdrawAddress.trim()) {
      toast.error('Please enter your wallet address');
      return;
    }

    if (amount > (wallet?.real_balance || 0)) {
      toast.error('Insufficient real balance');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('transactions')
        .insert({
          user_id: user?.id,
          type: 'withdrawal',
          amount,
          status: 'pending',
          wallet_address: withdrawAddress,
          network,
        });

      if (error) throw error;
      
      toast.success('Withdrawal request submitted!');
      setWithdrawAmount('');
      setWithdrawAddress('');
      await fetchTransactions();
    } catch (error) {
      toast.error('Failed to submit withdrawal request');
    } finally {
      setSubmitting(false);
    }
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success('Address copied!');
  };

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

  if (isAdmin) {
    return <Navigate to="/admin" />;
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-4 h-4 text-success" />;
      case 'rejected': return <XCircle className="w-4 h-4 text-destructive" />;
      default: return <Clock className="w-4 h-4 text-warning" />;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-32 lg:pb-0">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <DashboardSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>
      
      <div className={`transition-all duration-300 lg:${sidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* Desktop Header */}
        <div className="hidden lg:block">
          <DashboardHeader onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        </div>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-card/95 backdrop-blur-xl border-b border-border/50">
          <div className="flex items-center justify-between px-4 py-3">
            <h1 className="text-lg font-bold text-foreground">Wallet</h1>
          </div>
        </header>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Balance Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card p-4 lg:p-6">
              <div className="flex items-center gap-2 mb-2">
                <Wallet className="w-5 h-5 text-success" />
                <span className="text-sm text-muted-foreground">Real Balance</span>
              </div>
              <p className="text-2xl lg:text-3xl font-bold font-mono text-foreground">
                ${wallet?.real_balance?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '0.00'}
              </p>
            </div>
            <div className="glass-card p-4 lg:p-6">
              <div className="flex items-center gap-2 mb-2">
                <Wallet className="w-5 h-5 text-primary" />
                <span className="text-sm text-muted-foreground">Demo Balance</span>
              </div>
              <p className="text-2xl lg:text-3xl font-bold font-mono text-foreground">
                ${wallet?.demo_balance?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '0.00'}
              </p>
            </div>
          </div>

          {/* Risk Warning */}
          <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-xs text-destructive/90">
              <strong>Risk Warning:</strong> Trading involves substantial risk. Never deposit more than you can afford to lose.
            </p>
          </div>

          {/* Deposit/Withdraw Tabs */}
          <Tabs defaultValue="deposit" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="deposit" className="flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4" />
                Deposit
              </TabsTrigger>
              <TabsTrigger value="withdraw" className="flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4" />
                Withdraw
              </TabsTrigger>
            </TabsList>

            <TabsContent value="deposit" className="mt-4">
              <div className="glass-card p-4 lg:p-6 space-y-4">
                <div>
                  <Label>Amount (USD)</Label>
                  <Input
                    type="number"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="100"
                    min="10"
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Minimum deposit: $10</p>
                </div>

                <div>
                  <Label>Network</Label>
                  <div className="flex gap-2 mt-2">
                    {['TRC20', 'ERC20'].map((n) => (
                      <button
                        key={n}
                        onClick={() => setNetwork(n)}
                        className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                          network === n 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-secondary/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Bitcoin className="w-5 h-5 text-warning" />
                    <span className="text-sm font-medium text-foreground">Send USDT to:</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-background rounded text-xs break-all">
                      {platformWallets[network as keyof typeof platformWallets]}
                    </code>
                    <button
                      onClick={() => copyAddress(platformWallets[network as keyof typeof platformWallets])}
                      className="p-2 hover:bg-secondary rounded-lg transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <Button 
                  onClick={handleDeposit} 
                  className="w-full" 
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Deposit Request'}
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="withdraw" className="mt-4">
              <div className="glass-card p-4 lg:p-6 space-y-4">
                <div>
                  <Label>Amount (USD)</Label>
                  <Input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="100"
                    min="10"
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Available: ${wallet?.real_balance?.toFixed(2) || '0.00'} • Min: $10
                  </p>
                </div>

                <div>
                  <Label>Network</Label>
                  <div className="flex gap-2 mt-2">
                    {['TRC20', 'ERC20'].map((n) => (
                      <button
                        key={n}
                        onClick={() => setNetwork(n)}
                        className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                          network === n 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Your Wallet Address</Label>
                  <Input
                    type="text"
                    value={withdrawAddress}
                    onChange={(e) => setWithdrawAddress(e.target.value)}
                    placeholder={network === 'TRC20' ? 'T...' : '0x...'}
                    className="mt-1"
                  />
                </div>

                <Button 
                  onClick={handleWithdraw} 
                  className="w-full" 
                  disabled={submitting || (wallet?.real_balance || 0) < 10}
                >
                  {submitting ? 'Submitting...' : 'Request Withdrawal'}
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          {/* Transaction History */}
          <div className="glass-card p-4 lg:p-6">
            <h3 className="text-lg font-semibold mb-4 text-foreground">Transaction History</h3>
            
            {loadingTx ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No transactions yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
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
                        <p className="font-medium text-sm text-foreground capitalize">{tx.type}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(tx.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold font-mono ${
                        tx.type === 'deposit' ? 'text-success' : 'text-foreground'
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
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};

export default WalletPage;
