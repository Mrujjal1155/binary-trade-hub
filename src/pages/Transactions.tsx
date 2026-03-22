import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ArrowDownLeft, Clock, CheckCircle, XCircle, Trophy, Ticket, Copy, Users, Zap, Receipt } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface UnifiedTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'tournament_join' | 'tournament_prize' | 'copy_trade' | 'signal_subscription';
  amount: number;
  status: string;
  created_at: string;
  network?: string | null;
  payment_method?: string | null;
  label?: string;
  external_transaction_id?: string | null;
  wallet_address?: string | null;
  admin_note?: string | null;
  processed_at?: string | null;
  profit?: number | null;
  is_demo?: boolean | null;
  starts_at?: string | null;
  expires_at?: string | null;
  duration_days?: number | null;
}

const Transactions: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedTx, setSelectedTx] = useState<UnifiedTransaction | null>(null);

  const typeParam = searchParams.get('type');
  const defaultTab = typeParam === 'deposit' ? 'deposits' : typeParam === 'withdrawal' ? 'withdrawals' : 'all';

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ['user-transactions', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return (data || []).map(tx => ({
        id: tx.id,
        type: tx.type as 'deposit' | 'withdrawal',
        amount: tx.amount,
        status: tx.status || 'pending',
        created_at: tx.created_at || '',
        network: tx.network,
        payment_method: tx.payment_method,
        external_transaction_id: tx.external_transaction_id,
        wallet_address: tx.wallet_address,
        admin_note: tx.admin_note,
        processed_at: tx.processed_at,
      })) as UnifiedTransaction[];
    },
    enabled: !!user,
  });

  const { data: tournamentTxs, isLoading: tournamentLoading } = useQuery({
    queryKey: ['tournament-transactions', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('tournament_participants')
        .select('id, tournament_id, joined_at, prize_won, prize_credited, prize_credited_at, tournaments(name, entry_fee, is_free)')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false });
      
      if (error) throw error;
      
      const items: UnifiedTransaction[] = [];
      for (const p of data || []) {
        const t = p.tournaments as any;
        items.push({
          id: `tj-${p.id}`,
          type: 'tournament_join',
          amount: t?.is_free ? 0 : (t?.entry_fee || 0),
          status: 'approved',
          created_at: p.joined_at,
          label: t?.name || 'Tournament',
        });
        if (p.prize_won && p.prize_won > 0 && p.prize_credited) {
          items.push({
            id: `tp-${p.id}`,
            type: 'tournament_prize',
            amount: p.prize_won,
            status: 'approved',
            created_at: p.prize_credited_at || p.joined_at,
            label: t?.name || 'Tournament',
          });
        }
      }
      return items;
    },
    enabled: !!user,
  });

  const { data: copyTradeTxs, isLoading: copyTradeLoading } = useQuery({
    queryKey: ['copytrade-transactions', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('copy_investments')
        .select('id, amount, status, created_at, profit, is_demo, copy_trading_plans(trader_name)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      return (data || []).map(ci => ({
        id: `ct-${ci.id}`,
        type: 'copy_trade' as const,
        amount: ci.amount,
        status: ci.status === 'completed' ? 'completed' : ci.status === 'active' ? 'running' : ci.status,
        created_at: ci.created_at,
        label: (ci.copy_trading_plans as any)?.trader_name || 'Copy Trade',
        is_demo: ci.is_demo,
        profit: ci.profit,
      })) as UnifiedTransaction[];
    },
    enabled: !!user,
  });

  const { data: signalSubTxs, isLoading: signalSubLoading } = useQuery({
    queryKey: ['signal-sub-transactions', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('copy_signal_subscriptions')
        .select('id, plan_id, starts_at, expires_at, created_at, copy_signal_plans(name, price, duration_days)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      return (data || []).map(sub => {
        const plan = sub.copy_signal_plans as any;
        return {
          id: `ss-${sub.id}`,
          type: 'signal_subscription' as const,
          amount: plan?.price || 0,
          status: 'approved',
          created_at: sub.created_at,
          label: plan?.name || 'Signal Plan',
          starts_at: sub.starts_at,
          expires_at: sub.expires_at,
          duration_days: plan?.duration_days || 0,
        } as UnifiedTransaction;
      });
    },
    enabled: !!user,
  });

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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-success/10 text-success border-success/20 text-[10px] px-2 py-0.5"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'completed':
        return <Badge className="bg-success/10 text-success border-success/20 text-[10px] px-2 py-0.5"><CheckCircle className="w-3 h-3 mr-1" />Complete</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-[10px] px-2 py-0.5"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      case 'running':
        return <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] px-2 py-0.5"><Clock className="w-3 h-3 mr-1" />Running</Badge>;
      default:
        return <Badge className="bg-warning/10 text-warning border-warning/20 text-[10px] px-2 py-0.5"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const allItems = [
    ...(transactions || []),
    ...(tournamentTxs || []),
    ...(copyTradeTxs || []),
    ...(signalSubTxs || []),
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const deposits = transactions?.filter(t => t.type === 'deposit') || [];
  const withdrawals = transactions?.filter(t => t.type === 'withdrawal') || [];
  const tournamentItems = tournamentTxs || [];
  const copyTradeItems = copyTradeTxs || [];
  const signalSubItems = signalSubTxs || [];

  const getIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-success/10 border border-success/15"><ArrowDownLeft className="w-5 h-5 text-success" /></div>;
      case 'withdrawal':
        return <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-warning/10 border border-warning/15"><ArrowUpRight className="w-5 h-5 text-warning" /></div>;
      case 'tournament_join':
        return <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-primary/10 border border-primary/15"><Ticket className="w-5 h-5 text-primary" /></div>;
      case 'tournament_prize':
        return <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/10 border border-amber-500/15"><Trophy className="w-5 h-5 text-amber-500" /></div>;
      case 'copy_trade':
        return <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-500/10 border border-blue-500/15"><Users className="w-5 h-5 text-blue-500" /></div>;
      case 'signal_subscription':
        return <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/10 border border-amber-500/15"><Zap className="w-5 h-5 text-amber-500" /></div>;
      default:
        return null;
    }
  };

  const getLabel = (tx: UnifiedTransaction) => {
    switch (tx.type) {
      case 'deposit': return 'Deposit';
      case 'withdrawal': return 'Withdrawal';
      case 'tournament_join': return `Joined: ${tx.label || 'Tournament'}`;
      case 'tournament_prize': return `Prize: ${tx.label || 'Tournament'}`;
      case 'copy_trade': return `Copy: ${tx.label || 'Trader'}`;
      case 'signal_subscription': return `Signal: ${tx.label || 'Subscription'}`;
    }
  };

  const getAmountColor = (type: string) => {
    switch (type) {
      case 'deposit':
      case 'tournament_prize':
        return 'text-success';
      case 'withdrawal':
        return 'text-warning';
      case 'tournament_join':
        return 'text-primary';
      case 'copy_trade':
      case 'signal_subscription':
        return 'text-amber-500';
      default:
        return 'text-foreground';
    }
  };

  const getAmountPrefix = (type: string) => {
    switch (type) {
      case 'deposit':
      case 'tournament_prize':
        return '+';
      case 'withdrawal':
      case 'tournament_join':
      case 'copy_trade':
      case 'signal_subscription':
        return '-';
      default:
        return '';
    }
  };

  const getPaymentMethodLabel = (method?: string | null) => {
    if (!method) return null;
    if (method === 'manual') return 'Manual Deposit';
    if (method.startsWith('withdraw:')) return method.replace('withdraw:', '');
    switch (method) {
      case 'nowpaybd': return 'NowPayBD';
      case 'nagad': return 'Nagad';
      case 'nowpayments': return 'NOWPayments';
      case 'muliwalletpay': return 'BlinkPay';
      case 'crypto': return 'Crypto';
      default: return method;
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied!');
  };

  const DetailRow = ({ label, value, copyable }: { label: string; value?: string | null; copyable?: boolean }) => {
    if (!value) return null;
    return (
      <div className="flex items-start justify-between py-2.5 border-b border-border/10 last:border-b-0">
        <span className="text-xs text-muted-foreground">{label}</span>
        <div className="flex items-center gap-1.5 max-w-[60%]">
          <span className="text-sm text-foreground font-medium text-right break-all">{value}</span>
          {copyable && (
            <button onClick={() => copyText(value)} className="p-1 rounded-lg hover:bg-muted/20 shrink-0 transition-colors">
              <Copy className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderTransactionList = (items: UnifiedTransaction[]) => (
    <div className="space-y-2">
      {items && items.length > 0 ? (
        items.map((tx) => (
          <div 
            key={tx.id} 
            className="p-4 rounded-2xl bg-card/40 backdrop-blur-sm border border-border/15 cursor-pointer active:scale-[0.98] transition-all hover:bg-card/60"
            onClick={() => setSelectedTx(tx)}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                {getIcon(tx.type)}
                <div>
                  <p className="font-semibold text-foreground text-sm">{getLabel(tx)}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(tx.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-mono font-bold text-sm ${getAmountColor(tx.type)}`}>
                  {tx.type === 'tournament_join' && tx.amount === 0 
                    ? 'Free' 
                    : `${getAmountPrefix(tx.type)}$${tx.amount.toFixed(2)}`}
                </p>
                {tx.type === 'copy_trade' && tx.profit !== null && tx.profit !== undefined && (
                  <p className={`text-xs font-mono ${tx.profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                    Profit: {tx.profit >= 0 ? '+' : ''}${tx.profit.toFixed(2)}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between">
              {getStatusBadge(tx.status)}
              {tx.network && (
                <span className="text-[10px] text-muted-foreground bg-muted/15 px-2 py-0.5 rounded-lg">{tx.network}</span>
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          <div className="w-12 h-12 rounded-2xl bg-muted/15 flex items-center justify-center mx-auto mb-3">
            <Receipt className="w-6 h-6 text-muted-foreground/50" />
          </div>
          <p className="text-sm">No transactions found</p>
        </div>
      )}
    </div>
  );

  const loading = transactionsLoading || tournamentLoading || copyTradeLoading || signalSubLoading;

  const pageContent = (
    <Tabs defaultValue={defaultTab} key={defaultTab}>
      <div className="overflow-x-auto -mx-1 px-1 pb-1 mb-3 scrollbar-none">
        <TabsList className="bg-card/40 backdrop-blur-sm border border-border/15 inline-flex w-max min-w-full gap-1 p-1">
          <TabsTrigger value="all" className="text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">All</TabsTrigger>
          <TabsTrigger value="deposits" className="text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">Deposits</TabsTrigger>
          <TabsTrigger value="withdrawals" className="text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">Withdrawals</TabsTrigger>
          <TabsTrigger value="copytrade" className="text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">Copy Trade</TabsTrigger>
          <TabsTrigger value="signals" className="text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">Signals</TabsTrigger>
          <TabsTrigger value="tournament" className="text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">Tournament</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="all">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          </div>
        ) : (
          renderTransactionList(allItems)
        )}
      </TabsContent>

      <TabsContent value="deposits">
        {renderTransactionList(deposits)}
      </TabsContent>

      <TabsContent value="withdrawals">
        {renderTransactionList(withdrawals)}
      </TabsContent>

      <TabsContent value="copytrade">
        {renderTransactionList(copyTradeItems)}
      </TabsContent>

      <TabsContent value="signals">
        {renderTransactionList(signalSubItems)}
      </TabsContent>

      <TabsContent value="tournament">
        {renderTransactionList(tournamentItems)}
      </TabsContent>
    </Tabs>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Transactions" description="View your deposit, withdrawal and transaction history." path="/transactions" noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />

      <div className="lg:hidden pb-20 pt-16">
        <div className="p-4 space-y-4">
          {/* Summary Cards */}
          {!loading && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-card/40 backdrop-blur-sm border border-success/15 p-3 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Deposits</p>
                <p className="text-sm font-bold text-success mt-1 font-mono">
                  ${deposits.reduce((s, t) => s + (t.status === 'approved' ? t.amount : 0), 0).toFixed(0)}
                </p>
              </div>
              <div className="rounded-2xl bg-card/40 backdrop-blur-sm border border-warning/15 p-3 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Withdrawals</p>
                <p className="text-sm font-bold text-warning mt-1 font-mono">
                  ${withdrawals.reduce((s, t) => s + (t.status === 'approved' ? t.amount : 0), 0).toFixed(0)}
                </p>
              </div>
              <div className="rounded-2xl bg-card/40 backdrop-blur-sm border border-primary/15 p-3 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</p>
                <p className="text-sm font-bold text-primary mt-1 font-mono">{allItems.length}</p>
              </div>
            </div>
          )}
          {pageContent}
        </div>
      </div>

      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                <Receipt className="w-4 h-4 text-primary" />
              </div>
              Transactions
            </h1>
            <p className="text-muted-foreground mt-1 ml-10">View your deposit, withdrawal, copy trade & tournament history</p>
          </div>
          <div className="max-w-4xl">
            {pageContent}
          </div>
        </main>
      </div>

      {/* Transaction Details Dialog */}
      <Dialog open={!!selectedTx} onOpenChange={(open) => !open && setSelectedTx(null)}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto bg-card/95 backdrop-blur-xl border-border/15">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedTx && getIcon(selectedTx.type)}
              <span>Transaction Details</span>
            </DialogTitle>
          </DialogHeader>
          {selectedTx && (
            <div className="space-y-1">
              {/* Amount highlight */}
              <div className="text-center py-4 rounded-2xl bg-muted/10 border border-border/10">
                <p className={`text-2xl font-bold font-mono ${getAmountColor(selectedTx.type)}`}>
                  {selectedTx.type === 'tournament_join' && selectedTx.amount === 0
                    ? 'Free Entry'
                    : `${getAmountPrefix(selectedTx.type)}$${selectedTx.amount.toFixed(2)}`}
                </p>
                <p className="text-sm text-muted-foreground mt-1 capitalize">
                  {selectedTx.type.replace('_', ' ')}
                </p>
              </div>

              {/* Details */}
              <div className="px-1">
                <DetailRow label="Transaction ID" value={selectedTx.id.startsWith('tj-') || selectedTx.id.startsWith('tp-') || selectedTx.id.startsWith('ct-') ? undefined : selectedTx.id} copyable />
                <DetailRow label="Date" value={new Date(selectedTx.created_at).toLocaleString()} />
                <DetailRow label="Status" value={selectedTx.status?.charAt(0).toUpperCase() + selectedTx.status?.slice(1)} />
                <DetailRow label="Type" value={getLabel(selectedTx)} />
                {selectedTx.label && (selectedTx.type === 'tournament_join' || selectedTx.type === 'tournament_prize') && (
                  <DetailRow label="Tournament" value={selectedTx.label} />
                )}
                {selectedTx.type === 'copy_trade' && selectedTx.label && (
                  <DetailRow label="Trader" value={selectedTx.label} />
                )}
                {selectedTx.type === 'copy_trade' && selectedTx.is_demo !== undefined && (
                  <DetailRow label="Account" value={selectedTx.is_demo ? 'Demo' : 'Real'} />
                )}
                {selectedTx.type === 'copy_trade' && selectedTx.profit !== null && selectedTx.profit !== undefined && (
                  <DetailRow label="Profit" value={`${selectedTx.profit >= 0 ? '+' : ''}$${selectedTx.profit.toFixed(2)}`} />
                )}
                {selectedTx.type === 'signal_subscription' && selectedTx.label && (
                  <DetailRow label="Plan" value={selectedTx.label} />
                )}
                {selectedTx.type === 'signal_subscription' && selectedTx.duration_days && (
                  <DetailRow label="Duration" value={`${selectedTx.duration_days} days`} />
                )}
                {selectedTx.type === 'signal_subscription' && selectedTx.starts_at && (
                  <DetailRow label="Starts At" value={new Date(selectedTx.starts_at).toLocaleString()} />
                )}
                {selectedTx.type === 'signal_subscription' && selectedTx.expires_at && (
                  <DetailRow label="Expires At" value={new Date(selectedTx.expires_at).toLocaleString()} />
                )}
                {selectedTx.type === 'signal_subscription' && selectedTx.expires_at && (
                  <DetailRow 
                    label="Status" 
                    value={new Date(selectedTx.expires_at) > new Date() ? 'Active' : 'Expired'} 
                  />
                )}
                <DetailRow label="Method" value={getPaymentMethodLabel(selectedTx.payment_method)} />
                <DetailRow label="Network" value={selectedTx.network} />
                <DetailRow label="TX Hash" value={selectedTx.external_transaction_id} copyable />
                <DetailRow label="Address" value={selectedTx.wallet_address} copyable />
                {selectedTx.processed_at && (
                  <DetailRow label="Processed At" value={new Date(selectedTx.processed_at).toLocaleString()} />
                )}
                <DetailRow label="Note" value={selectedTx.admin_note} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Transactions;
