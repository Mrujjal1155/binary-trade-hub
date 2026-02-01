import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Bitcoin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  ArrowLeft,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { Link, Navigate } from 'react-router-dom';

const CryptoPaymentStatus: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  const { data: cryptoTransactions, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['crypto-transactions', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'deposit')
        .eq('payment_method', 'nowpayments')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <Badge className="bg-success/20 text-success border-success/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Confirmed
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-destructive/20 text-destructive border-destructive/30">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge className="bg-warning/20 text-warning border-warning/30">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  const getStatusProgress = (status: string) => {
    switch (status) {
      case 'approved':
        return 100;
      case 'rejected':
        return 100;
      default:
        return 50;
    }
  };

  const getStatusSteps = (status: string) => {
    const steps = [
      { label: 'Invoice Created', completed: true },
      { label: 'Awaiting Payment', completed: status !== 'pending' || true },
      { label: 'Confirming', completed: status === 'approved' || status === 'rejected' },
      { label: status === 'rejected' ? 'Failed' : 'Credited', completed: status === 'approved' },
    ];
    return steps;
  };

  return (
    <div className="min-h-screen bg-background flex">
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      
      <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'} pt-16 lg:pt-0`}>
        <div className="p-4 lg:p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/wallet">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Bitcoin className="w-6 h-6 text-primary" />
                  Crypto Payment Status
                </h1>
                <p className="text-muted-foreground text-sm">
                  Track your cryptocurrency deposit confirmations
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={() => refetch()}
              disabled={isRefetching}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {/* Info Card */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-primary/20">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-sm">Payment Processing Time</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Crypto payments typically require 1-6 network confirmations depending on the coin. 
                    Bitcoin may take 10-60 minutes, while faster coins like USDT (TRC20) take 1-5 minutes.
                    This page auto-refreshes every 30 seconds.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Transactions List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : cryptoTransactions && cryptoTransactions.length > 0 ? (
            <div className="space-y-4">
              {cryptoTransactions.map((tx) => (
                <Card key={tx.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-full bg-primary/20">
                          <Bitcoin className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">
                            ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(tx.created_at || ''), 'MMM dd, yyyy HH:mm')}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(tx.status || 'pending')}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Progress Steps */}
                    <div className="relative">
                      <div className="flex justify-between items-center">
                        {getStatusSteps(tx.status || 'pending').map((step, index) => (
                          <div key={index} className="flex flex-col items-center flex-1">
                            <div 
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                                step.completed 
                                  ? tx.status === 'rejected' && index === 3
                                    ? 'bg-destructive text-destructive-foreground'
                                    : 'bg-success text-success-foreground'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {step.completed ? (
                                tx.status === 'rejected' && index === 3 ? (
                                  <XCircle className="w-4 h-4" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4" />
                                )
                              ) : (
                                index + 1
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground mt-1 text-center">
                              {step.label}
                            </span>
                          </div>
                        ))}
                      </div>
                      {/* Progress Line */}
                      <div className="absolute top-4 left-0 right-0 h-0.5 bg-muted -z-10 mx-8">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            tx.status === 'rejected' ? 'bg-destructive' : 'bg-success'
                          }`}
                          style={{ width: `${getStatusProgress(tx.status || 'pending')}%` }}
                        />
                      </div>
                    </div>

                    {/* Transaction Details */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
                      <div>
                        <p className="text-xs text-muted-foreground">Network</p>
                        <p className="text-sm font-medium">{tx.network || 'Auto-select'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Transaction ID</p>
                        <p className="text-sm font-mono truncate">
                          {tx.external_transaction_id || 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* Status Message */}
                    {tx.status === 'pending' && (
                      <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                        <p className="text-xs text-warning">
                          ⏳ Your payment is being processed. Please wait for network confirmations.
                          Do not close this page.
                        </p>
                      </div>
                    )}
                    {tx.status === 'approved' && (
                      <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                        <p className="text-xs text-success">
                          ✅ Payment confirmed! ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} has been credited to your wallet.
                        </p>
                      </div>
                    )}
                    {tx.status === 'rejected' && (
                      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                        <p className="text-xs text-destructive">
                          ❌ Payment failed or expired. {tx.admin_note || 'Please try again or contact support.'}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="p-4 rounded-full bg-muted mb-4">
                  <Bitcoin className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-medium text-lg mb-2">No Crypto Deposits</h3>
                <p className="text-muted-foreground text-sm text-center max-w-md">
                  You haven't made any cryptocurrency deposits yet. 
                  Start by depositing crypto from the Wallet page.
                </p>
                <Link to="/wallet" className="mt-4">
                  <Button>
                    Go to Wallet
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default CryptoPaymentStatus;
