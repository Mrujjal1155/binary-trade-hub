import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle, XCircle, Trophy, Ticket } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import AppSidebar from '@/components/dashboard/AppSidebar';

import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

interface UnifiedTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'tournament_join' | 'tournament_prize';
  amount: number;
  status: string;
  created_at: string;
  network?: string | null;
  payment_method?: string | null;
  label?: string;
}

const Transactions: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
        // Join entry
        items.push({
          id: `tj-${p.id}`,
          type: 'tournament_join',
          amount: t?.is_free ? 0 : (t?.entry_fee || 0),
          status: 'approved',
          created_at: p.joined_at,
          label: t?.name || 'Tournament',
        });
        // Prize win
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
        return <Badge className="bg-success/20 text-success border-success/30"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge className="bg-warning/20 text-warning border-warning/30"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const allItems = [
    ...(transactions || []),
    ...(tournamentTxs || []),
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const deposits = transactions?.filter(t => t.type === 'deposit') || [];
  const withdrawals = transactions?.filter(t => t.type === 'withdrawal') || [];
  const tournamentItems = tournamentTxs || [];

  const getIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return <div className="w-10 h-10 rounded-full flex items-center justify-center bg-success/20"><ArrowDownLeft className="w-5 h-5 text-success" /></div>;
      case 'withdrawal':
        return <div className="w-10 h-10 rounded-full flex items-center justify-center bg-warning/20"><ArrowUpRight className="w-5 h-5 text-warning" /></div>;
      case 'tournament_join':
        return <div className="w-10 h-10 rounded-full flex items-center justify-center bg-primary/20"><Ticket className="w-5 h-5 text-primary" /></div>;
      case 'tournament_prize':
        return <div className="w-10 h-10 rounded-full flex items-center justify-center bg-accent/20"><Trophy className="w-5 h-5 text-accent-foreground" /></div>;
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
      default: return tx.type;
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
        return '-';
      case 'tournament_join':
        return '';
      default:
        return '';
    }
  };

  const TransactionList = ({ items }: { items: UnifiedTransaction[] }) => (
    <div className="space-y-2">
      {items && items.length > 0 ? (
        items.map((tx) => (
          <div key={tx.id} className="p-4 rounded-xl bg-card border border-border/50">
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
                <p className={`font-mono font-bold ${getAmountColor(tx.type)}`}>
                  {tx.type === 'tournament_join' && tx.amount === 0 
                    ? 'Free' 
                    : `${getAmountPrefix(tx.type)}$${tx.amount.toFixed(2)}`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between">
              {getStatusBadge(tx.status)}
              {tx.network && (
                <span className="text-xs text-muted-foreground">{tx.network}</span>
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          No transactions found
        </div>
      )}
    </div>
  );

  const loading = transactionsLoading || tournamentLoading;

  const PageContent = () => (
    <Tabs defaultValue="all">
      <TabsList className="w-full bg-secondary/50 mb-4">
        <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
        <TabsTrigger value="deposits" className="flex-1">Deposits</TabsTrigger>
        <TabsTrigger value="withdrawals" className="flex-1">Withdrawals</TabsTrigger>
        <TabsTrigger value="tournament" className="flex-1">Tournament</TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          </div>
        ) : (
          <TransactionList items={allItems} />
        )}
      </TabsContent>

      <TabsContent value="deposits">
        <TransactionList items={deposits} />
      </TabsContent>

      <TabsContent value="withdrawals">
        <TransactionList items={withdrawals} />
      </TabsContent>

      <TabsContent value="tournament">
        <TransactionList items={tournamentItems} />
      </TabsContent>
    </Tabs>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      <header className="lg:hidden sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Transactions</h1>
        </div>
      </header>

      <div className="lg:hidden pb-20">
        <div className="p-4">
          <PageContent />
        </div>
      </div>

      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
            <p className="text-muted-foreground">View your deposit, withdrawal & tournament history</p>
          </div>
          <div className="max-w-4xl">
            <PageContent />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Transactions;