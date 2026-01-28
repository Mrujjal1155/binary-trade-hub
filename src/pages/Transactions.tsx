import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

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
      return data || [];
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

  const deposits = transactions?.filter(t => t.type === 'deposit') || [];
  const withdrawals = transactions?.filter(t => t.type === 'withdrawal') || [];

  const TransactionList = ({ items }: { items: typeof transactions }) => (
    <div className="space-y-2">
      {items && items.length > 0 ? (
        items.map((tx) => (
          <div key={tx.id} className="p-4 rounded-xl bg-card border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  tx.type === 'deposit' ? 'bg-success/20' : 'bg-warning/20'
                }`}>
                  {tx.type === 'deposit' ? (
                    <ArrowDownLeft className="w-5 h-5 text-success" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5 text-warning" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground capitalize">{tx.type}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(tx.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-mono font-bold ${tx.type === 'deposit' ? 'text-success' : 'text-warning'}`}>
                  {tx.type === 'deposit' ? '+' : '-'}${tx.amount.toFixed(2)}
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

  const PageContent = () => (
    <Tabs defaultValue="all">
      <TabsList className="w-full bg-secondary/50 mb-4">
        <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
        <TabsTrigger value="deposits" className="flex-1">Deposits</TabsTrigger>
        <TabsTrigger value="withdrawals" className="flex-1">Withdrawals</TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        {transactionsLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          </div>
        ) : (
          <TransactionList items={transactions} />
        )}
      </TabsContent>

      <TabsContent value="deposits">
        <TransactionList items={deposits} />
      </TabsContent>

      <TabsContent value="withdrawals">
        <TransactionList items={withdrawals} />
      </TabsContent>
    </Tabs>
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
          <h1 className="text-lg font-bold text-foreground">Transactions</h1>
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
            <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
            <p className="text-muted-foreground">View your deposit and withdrawal history</p>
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
