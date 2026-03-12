import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import PageSEO from '@/components/PageSEO';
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
  Copy,
  Loader2,
  Zap,
  AlertTriangle,
  Hourglass,
  ShieldCheck
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { format, formatDistanceToNow } from 'date-fns';
import { Link, Navigate } from 'react-router-dom';
import { toast } from 'sonner';

interface MuliWalletPayPayment {
  payment_id: string;
  payment_address: string;
  qr_code_url: string;
  amount: number;
  token: string;
  network: string;
  expires_at: string;
  transaction_id: string;
}

const CryptoPaymentStatus: React.FC = () => {
  const { user, isLoading: authLoading, refreshWallet } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [searchParams] = useSearchParams();
  const gateway = searchParams.get('gateway');
  const transactionId = searchParams.get('transactionId');
  
  const [muliPayment, setMuliPayment] = useState<MuliWalletPayPayment | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>('');

  // Load MuliWalletPay payment from sessionStorage
  useEffect(() => {
    if (gateway === 'muliwalletpay') {
      const stored = sessionStorage.getItem('muliwalletpay_payment');
      if (stored) {
        setMuliPayment(JSON.parse(stored));
      }
    }
  }, [gateway]);

  // Update countdown timer
  useEffect(() => {
    if (!muliPayment?.expires_at) return;
    
    const interval = setInterval(() => {
      const now = new Date();
      const expires = new Date(muliPayment.expires_at);
      const diff = expires.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeLeft('Expired');
        clearInterval(interval);
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${minutes}:${seconds.toString().padStart(2, '0')}`);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [muliPayment?.expires_at]);

  const { data: cryptoTransactions, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['crypto-transactions', user?.id, gateway],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const paymentMethods = gateway === 'muliwalletpay' 
        ? ['muliwalletpay'] 
        : ['nowpayments', 'muliwalletpay'];
      
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .eq('type', 'deposit')
        .in('payment_method', paymentMethods)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
    refetchInterval: 15000, // Auto-refresh every 15 seconds
  });

  const hasRefreshedApprovedBalance = useRef<string | null>(null);
  const hasTriedVerify = useRef<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Auto-verify pending BlinkPay payments
  const verifyPayment = useCallback(async (txId: string) => {
    if (isVerifying) return;
    setIsVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('blinkpay-verify-payment', {
        body: { transactionId: txId },
      });

      console.log('Verify payment result:', data, error);

      if (data?.status === 'approved' || data?.credited) {
        toast.success('Payment confirmed! Balance credited.');
        await refreshWallet();
        refetch();
      } else if (data?.status === 'rejected') {
        toast.error('Payment failed or expired.');
        refetch();
      } else if (data?.already_processed) {
        // Already processed, just refresh
        if (data.status === 'approved') {
          await refreshWallet();
        }
      } else {
        // Still pending
        console.log('Payment still pending or could not verify');
      }
    } catch (err) {
      console.error('Verify error:', err);
    } finally {
      setIsVerifying(false);
    }
  }, [isVerifying, refreshWallet, refetch]);

  const retryCount = useRef(0);

  // Auto-verify on page load for pending transactions with retries
  useEffect(() => {
    if (!cryptoTransactions?.length || !transactionId) return;

    const targetTx = cryptoTransactions.find((tx) => tx.id === transactionId);
    if (!targetTx) return;

    // If approved, refresh wallet
    if (targetTx.status === 'approved' && hasRefreshedApprovedBalance.current !== targetTx.id) {
      hasRefreshedApprovedBalance.current = targetTx.id;
      void refreshWallet();
      return;
    }

    // If pending and BlinkPay, auto-verify with retries (3s, 8s, 15s)
    if (targetTx.status === 'pending' && targetTx.payment_method === 'muliwalletpay') {
      if (hasTriedVerify.current !== targetTx.id) {
        hasTriedVerify.current = targetTx.id;
        retryCount.current = 0;
      }
      
      if (retryCount.current < 3) {
        const delays = [3000, 8000, 15000];
        const delay = delays[retryCount.current] || 15000;
        const timer = setTimeout(() => {
          retryCount.current += 1;
          verifyPayment(targetTx.id);
        }, delay);
        return () => clearTimeout(timer);
      }
    }
  }, [cryptoTransactions, transactionId, refreshWallet, verifyPayment]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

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
      <PageSEO title="Crypto Payment Status" noIndex />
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

          {/* MuliWalletPay Active Payment */}
          {gateway === 'muliwalletpay' && muliPayment && (
            <Card className="border-violet-500/30 bg-violet-500/5">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-violet-500/20">
                      <Zap className="w-5 h-5 text-violet-500" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Active Payment</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        Send exactly {muliPayment.amount} {muliPayment.token}
                      </p>
                    </div>
                  </div>
                  <Badge className={timeLeft === 'Expired' ? 'bg-destructive/20 text-destructive' : 'bg-warning/20 text-warning'}>
                    <Clock className="w-3 h-3 mr-1" />
                    {timeLeft || 'Loading...'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* QR Code */}
                <div className="flex flex-col items-center gap-4">
                  <div className="p-4 bg-white rounded-xl">
                    <img 
                      src={muliPayment.qr_code_url} 
                      alt="Payment QR Code" 
                      className="w-48 h-48"
                    />
                  </div>
                  <p className="text-sm text-center text-muted-foreground">
                    Scan this QR code with your wallet app
                  </p>
                </div>

                {/* Payment Address */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Payment Address ({muliPayment.network.toUpperCase()})</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-3 bg-muted rounded-lg text-xs font-mono break-all">
                      {muliPayment.payment_address}
                    </code>
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => copyToClipboard(muliPayment.payment_address)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Amount */}
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="text-sm text-muted-foreground">Amount to send:</span>
                  <span className="font-bold text-lg">{muliPayment.amount} {muliPayment.token}</span>
                </div>

                {/* Warning */}
                <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                  <p className="text-xs text-warning">
                    <AlertTriangle className="w-3.5 h-3.5 inline mr-1" /> Send exactly {muliPayment.amount} {muliPayment.token} on <strong>{muliPayment.network.toUpperCase()}</strong> network. 
                    Sending wrong amount or using wrong network may result in lost funds.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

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
                    This page auto-refreshes every 15 seconds.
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
              <h2 className="text-lg font-semibold">Transaction History</h2>
              {cryptoTransactions.map((tx) => (
                <Card key={tx.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${tx.payment_method === 'muliwalletpay' ? 'bg-violet-500/20' : 'bg-primary/20'}`}>
                          {tx.payment_method === 'muliwalletpay' ? (
                            <Zap className="w-5 h-5 text-violet-500" />
                          ) : (
                            <Bitcoin className="w-5 h-5 text-primary" />
                          )}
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
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                          <p className="text-xs text-warning">
                            <Hourglass className="w-3.5 h-3.5 inline mr-1" /> Your payment is being processed. Please wait for network confirmations.
                          </p>
                        </div>
                        {tx.payment_method === 'muliwalletpay' && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full"
                            disabled={isVerifying}
                            onClick={() => verifyPayment(tx.id)}
                          >
                            {isVerifying ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <ShieldCheck className="w-4 h-4 mr-2" />
                            )}
                            {isVerifying ? 'Verifying...' : 'Verify Payment Status'}
                          </Button>
                        )}
                      </div>
                    )}
                    {tx.status === 'approved' && (
                      <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                        <p className="text-xs text-success">
                          <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" /> Payment confirmed! ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} has been credited to your wallet.
                        </p>
                      </div>
                    )}
                    {tx.status === 'rejected' && (
                      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                        <p className="text-xs text-destructive">
                          <XCircle className="w-3.5 h-3.5 inline mr-1" /> Payment failed or expired. {tx.admin_note || 'Please try again or contact support.'}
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
