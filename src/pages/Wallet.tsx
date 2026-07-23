import React, { useState, useEffect, useMemo } from 'react';
import PageSEO from '@/components/PageSEO';
import { QRCodeSVG } from 'qrcode.react';
import { Navigate, useNavigate } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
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
  Bitcoin,
  CreditCard,
  Loader2,
  ExternalLink,
  ChevronLeft,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { usePaymentGatewaySettings, useNagadGatewaySettings, useNowPaymentsGatewaySettings, useBlinkPayGatewaySettings, useAjkerPayGatewaySettings } from '@/hooks/usePaymentGateway';
import { useManualGateways } from '@/hooks/useManualGateways';
import { useWithdrawalMethods } from '@/hooks/useWithdrawalMethods';
import { Smartphone, Coins, Zap, ChevronRight } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select as SelectUI,
  SelectContent as SelectContentUI,
  SelectItem as SelectItemUI,
  SelectTrigger as SelectTriggerUI,
  SelectValue as SelectValueUI,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  wallet_address?: string;
  network?: string;
  payment_method?: string;
  admin_note?: string;
  created_at: string;
  processed_at?: string;
  external_transaction_id?: string;
}

const WalletPage: React.FC = () => {
  const { isAuthenticated, isAdmin, wallet, user, isLoading, refreshWallet, updateBalance, profile } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [depositAmount, setDepositAmount] = useState('100');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [network, setNetwork] = useState('TRC20');
  const [depositMethod, setDepositMethod] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const { data: paymentSettings } = usePaymentGatewaySettings();
  const { data: nagadSettings } = useNagadGatewaySettings();
  const { data: nowPaymentsSettings } = useNowPaymentsGatewaySettings();
  const { data: blinkPaySettings } = useBlinkPayGatewaySettings();
  const { data: ajkerPaySettings } = useAjkerPayGatewaySettings();
  const { data: manualGateways } = useManualGateways();
  const { data: withdrawalMethods } = useWithdrawalMethods();
  const [selectedManualGateway, setSelectedManualGateway] = useState<string | null>(null);
  const [selectedWithdrawMethod, setSelectedWithdrawMethod] = useState<string | null>(null);
  const [withdrawFormData, setWithdrawFormData] = useState<Record<string, string | boolean>>({});
  const [txHash, setTxHash] = useState('');

  const availableAutoGateways = useMemo(() => {
    const methods: string[] = [];
    if (paymentSettings?.nowpaybd_enabled) methods.push('nowpaybd');
    if (nagadSettings?.enabled) methods.push('nagad');
    if (nowPaymentsSettings?.enabled) methods.push('nowpayments');
    if (blinkPaySettings?.enabled) methods.push('muliwalletpay');
    if (ajkerPaySettings?.enabled) methods.push('ajkerpay');
    return methods;
  }, [
    paymentSettings?.nowpaybd_enabled,
    nagadSettings?.enabled,
    nowPaymentsSettings?.enabled,
    blinkPaySettings?.enabled,
    ajkerPaySettings?.enabled,
  ]);

  useEffect(() => {
    if (selectedManualGateway) return;

    if (availableAutoGateways.length === 0) {
      if (depositMethod !== '') setDepositMethod('');
      return;
    }

    if (!availableAutoGateways.includes(depositMethod)) {
      setDepositMethod(availableAutoGateways[0]);
    }
  }, [availableAutoGateways, depositMethod, selectedManualGateway]);

  useEffect(() => {
    if (!selectedManualGateway) return;
    if (!manualGateways?.some(gw => gw.id === selectedManualGateway)) {
      setSelectedManualGateway(null);
      setDepositMethod(availableAutoGateways[0] || '');
    }
  }, [manualGateways, selectedManualGateway, availableAutoGateways]);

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

  const handleNowPayBDDeposit = async () => {
    if (!paymentSettings?.nowpaybd_enabled) {
      toast.error('NowPayBD gateway is not available right now');
      return;
    }

    
    const amount = parseFloat(depositAmount);
    const minDeposit = paymentSettings?.min_deposit || 10;
    const maxDeposit = paymentSettings?.max_deposit || 10000;

    if (isNaN(amount) || amount < minDeposit) {
      toast.error(`Minimum deposit is $${minDeposit}`);
      return;
    }

    if (amount > maxDeposit) {
      toast.error(`Maximum deposit is $${maxDeposit}`);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('nowpaybd-create-payment', {
        body: { amount },
      });

      if (error) throw error;

      if (data.payment_url) {
        toast.success('Redirecting to payment page...');
        // Open payment URL in current window
        window.location.href = data.payment_url;
      } else {
        throw new Error('No payment URL received');
      }
    } catch (error: any) {
      console.error('Payment creation error:', error);
      toast.error(error.message || 'Failed to create payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNagadDeposit = async () => {
    if (!nagadSettings?.enabled) {
      toast.error('Nagad gateway is not available right now');
      return;
    }

    
    const amount = parseFloat(depositAmount);
    const minDeposit = nagadSettings?.min_deposit || 100;
    const maxDeposit = nagadSettings?.max_deposit || 50000;

    if (isNaN(amount) || amount < minDeposit) {
      toast.error(`Minimum deposit is BDT ${minDeposit}`);
      return;
    }

    if (amount > maxDeposit) {
      toast.error(`Maximum deposit is BDT ${maxDeposit}`);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('nagad-create-payment', {
        body: { amount },
      });

      if (error) throw error;

      if (data.payment_url) {
        toast.success('Redirecting to Nagad payment...');
        window.location.href = data.payment_url;
      } else {
        throw new Error('No payment URL received');
      }
    } catch (error: unknown) {
      console.error('Nagad payment error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create payment';
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNowPaymentsDeposit = async () => {
    if (!nowPaymentsSettings?.enabled) {
      toast.error('NOWPayments gateway is not available right now');
      return;
    }

    
    const amount = parseFloat(depositAmount);
    const minDeposit = nowPaymentsSettings?.min_deposit || 10;
    const maxDeposit = nowPaymentsSettings?.max_deposit || 10000;

    if (isNaN(amount) || amount < minDeposit) {
      toast.error(`Minimum deposit is $${minDeposit}`);
      return;
    }

    if (amount > maxDeposit) {
      toast.error(`Maximum deposit is $${maxDeposit}`);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('nowpayments-create-invoice', {
        body: { amount, payCurrency: nowPaymentsSettings?.default_currency },
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Payment service error');
      }

      console.log('NOWPayments response:', data);

      if (data?.invoice_url) {
        toast.success('Opening payment page...');
        // Try new window first, fallback to redirect
        const paymentWindow = window.open(data.invoice_url, '_blank');
        if (!paymentWindow) {
          // If popup blocked, redirect in same window
          window.location.href = data.invoice_url;
        }
      } else if (data?.error) {
        throw new Error(data.error);
      } else {
        throw new Error('No invoice URL received');
      }
    } catch (error: unknown) {
      console.error('NOWPayments error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create payment';
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCryptoDeposit = async () => {
    
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount < 10) {
      toast.error('Minimum deposit is $10');
      return;
    }

    if (!txHash.trim()) {
      toast.error('Please enter your Transaction ID / Hash');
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
          payment_method: selectedManualGateway ? 'manual' : 'crypto',
          external_transaction_id: txHash.trim(),
        });

      if (error) throw error;
      
      toast.success('Deposit request submitted! Admin will verify your transaction.');
      setTxHash('');
      await fetchTransactions();
    } catch (error) {
      toast.error('Failed to submit deposit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (profile?.kyc_status !== 'verified') {
      toast.error('Please complete KYC verification before making withdrawals');
      return;
    }
    const amount = parseFloat(withdrawAmount);
    
    const selectedMethod = withdrawalMethods?.find(m => m.id === selectedWithdrawMethod);
    const minAmount = selectedMethod?.min_amount || 10;
    const maxAmount = selectedMethod?.max_amount || 999999;
    const currency = selectedMethod?.currency || 'USD';

    if (isNaN(amount) || amount < minAmount) {
      toast.error(`Minimum withdrawal is ${minAmount} ${currency}`);
      return;
    }

    if (amount > maxAmount) {
      toast.error(`Maximum withdrawal is ${maxAmount} ${currency}`);
      return;
    }

    // Validate required user fields
    if (selectedMethod) {
      for (const field of selectedMethod.user_fields) {
        if (field.required !== false) {
          const val = withdrawFormData[field.id];
          if (!val || (typeof val === 'string' && !val.trim())) {
            toast.error(`Please fill in: ${field.label}`);
            return;
          }
        }
      }
    }

    if (amount > (wallet?.real_balance || 0)) {
      toast.error('Insufficient real balance');
      return;
    }

    // Calculate charges
    const fixedCharge = selectedMethod?.fixed_charge || 0;
    const percentCharge = selectedMethod?.percent_charge || 0;
    const totalCharge = fixedCharge + (amount * percentCharge / 100);

    setSubmitting(true);
    try {
      // Deduct balance from DB immediately
      const { error: deductError } = await supabase.rpc('deduct_trade_balance', {
        p_user_id: user?.id,
        p_amount: amount,
        p_is_demo: false,
      });

      if (deductError) throw new Error(deductError.message);

      // Update local state
      updateBalance(-amount, false);

      // Build wallet address from form data for compatibility
      const formDataStr = selectedMethod ? 
        selectedMethod.user_fields.map(f => `${f.label}: ${withdrawFormData[f.id] || ''}`).join(' | ') 
        : withdrawAddress;

      // Extract network info from user fields if available
      const userFieldValues = selectedMethod?.user_fields
        .map(f => withdrawFormData[f.id])
        .filter(v => typeof v === 'string' && v.trim())
        .join(', ') || '';

      const { error } = await supabase
        .from('transactions')
        .insert({
          user_id: user?.id,
          type: 'withdrawal',
          amount,
          status: 'pending',
          wallet_address: formDataStr || withdrawAddress,
          network: userFieldValues || selectedMethod?.name || network,
          payment_method: selectedMethod ? `withdraw:${selectedMethod.name}` : 'crypto',
          admin_note: totalCharge > 0 ? `Charge: ${totalCharge.toFixed(4)} ${currency}` : undefined,
        });

      if (error) {
        // Refund balance back on transaction insert error
        await supabase.rpc('increment_wallet_balance', {
          p_user_id: user?.id,
          p_column: 'real_balance',
          p_amount: amount,
        });
        updateBalance(amount, false);
        throw error;
      }
      
      toast.success('Withdrawal request submitted! Balance deducted.');
      setWithdrawAmount('');
      setWithdrawAddress('');
      setWithdrawFormData({});
      setSelectedWithdrawMethod(null);
      await fetchTransactions();
      await refreshWallet();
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
      case 'approved': return <CheckCircle className="w-3.5 h-3.5" />;
      case 'rejected': return <XCircle className="w-3.5 h-3.5" />;
      default: return <Clock className="w-3.5 h-3.5" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const base = "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider border";
    switch (status) {
      case 'approved':
        return <span className={`${base} bg-success/10 border-success/25 text-success`}>{getStatusIcon(status)}Completed</span>;
      case 'rejected':
        return <span className={`${base} bg-destructive/10 border-destructive/25 text-destructive`}>{getStatusIcon(status)}Rejected</span>;
      default:
        return <span className={`${base} bg-warning/10 border-warning/25 text-warning`}>{getStatusIcon(status)}Pending</span>;
    }
  };

  const getPaymentMethodLabel = (method?: string) => {
    if (!method) return 'N/A';
    if (method === 'manual') return 'Manual Deposit';
    if (method.startsWith('withdraw:')) return method.replace('withdraw:', '');
    switch (method) {
      case 'nowpaybd': return 'NowPayBD';
      case 'nagad': return 'Nagad';
      case 'nowpayments': return 'NOWPayments';
      case 'muliwalletpay': return 'BlinkPay';
      case 'ajkerpay': return 'AjkerPay';
      case 'crypto': return 'Crypto';
      default: return method;
    }
  };

  const handleAjkerPayDeposit = async () => {
    if (!ajkerPaySettings?.enabled) {
      toast.error('AjkerPay gateway is not available right now');
      return;
    }

    
    const amount = parseFloat(depositAmount);
    const minDeposit = ajkerPaySettings?.min_deposit || 10;
    const maxDeposit = ajkerPaySettings?.max_deposit || 50000;
    const usdToBdtRate = ajkerPaySettings?.usd_to_bdt_rate || 128;

    if (isNaN(amount) || amount < minDeposit) {
      toast.error(`Minimum deposit is $${minDeposit}`);
      return;
    }

    if (amount > maxDeposit) {
      toast.error(`Maximum deposit is $${maxDeposit}`);
      return;
    }

    const bdtAmount = Math.round(amount * usdToBdtRate);

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('ajkerpay-create-payment', {
        body: { amount, bdt_amount: bdtAmount, usd_to_bdt_rate: usdToBdtRate },
      });

      if (error) throw error;

      if (data.payment_url) {
        toast.success('Redirecting to AjkerPay...');
        window.location.href = data.payment_url;
      } else {
        throw new Error('No payment URL received');
      }
    } catch (error: any) {
      console.error('AjkerPay payment error:', error);
      toast.error(error.message || 'Failed to create payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlinkPayDeposit = async () => {
    if (!blinkPaySettings?.enabled) {
      toast.error('BlinkPay gateway is not available right now');
      return;
    }

    
    const amount = parseFloat(depositAmount);
    const minDeposit = blinkPaySettings?.min_deposit || 10;
    const maxDeposit = blinkPaySettings?.max_deposit || 10000;

    if (isNaN(amount) || amount < minDeposit) {
      toast.error(`Minimum deposit is $${minDeposit}`);
      return;
    }

    if (amount > maxDeposit) {
      toast.error(`Maximum deposit is $${maxDeposit}`);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('muliwalletpay-create-payment', {
        body: { 
          amount, 
          currency: blinkPaySettings?.default_currency || 'USDT',
          network: blinkPaySettings?.default_network || 'tron',
        },
      });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Payment service error');
      }

      console.log('BlinkPay response:', data);

      if (data?.success && data?.payment_url) {
        toast.success('Payment invoice created! Opening checkout...');
        // Open payment page in new tab; fallback to same tab when popup is blocked
        const paymentWindow = window.open(data.payment_url, '_blank');
        if (!paymentWindow) {
          window.location.href = data.payment_url;
        }
      } else if (data?.error) {
        throw new Error(data.error);
      } else {
        throw new Error('Failed to create payment invoice');
      }
    } catch (error: unknown) {
      console.error('BlinkPay error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create payment';
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Wallet" description="Manage your funds - deposit, withdraw and track your balance on Bitoria Option." path="/wallet" noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-3 lg:p-6 space-y-3 lg:space-y-5 max-w-[1400px] mx-auto">
          {/* Page Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Wallet className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h1 className="text-base lg:text-xl font-bold text-foreground tracking-tight">Wallet</h1>
                <p className="text-[11px] lg:text-xs text-muted-foreground/70 uppercase tracking-wider font-medium">Deposits · Withdrawals · History</p>
              </div>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              Live
            </div>
          </div>

          {/* Balance Cards */}
          <div className="grid grid-cols-2 gap-2.5 lg:gap-3">
            <div className="relative overflow-hidden rounded-lg border border-primary/20 bg-card p-4 lg:p-5 hover:border-primary/40 transition-colors">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-transparent pointer-events-none" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] text-muted-foreground/70 font-semibold uppercase tracking-wider">Real Balance</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary/15 text-primary uppercase tracking-wider">USD</span>
                </div>
                <p className="text-2xl lg:text-3xl font-bold font-mono text-foreground tabular-nums leading-none">
                  ${wallet?.real_balance?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                </p>
                <p className="text-[10px] text-muted-foreground/60 mt-2 uppercase tracking-wider">Tradable · Withdrawable</p>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-lg border border-border/30 bg-card p-4 lg:p-5 hover:border-border/50 transition-colors">
              <div className="absolute inset-0 bg-gradient-to-br from-muted/20 via-transparent to-transparent pointer-events-none" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] text-muted-foreground/70 font-semibold uppercase tracking-wider">Demo Balance</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-muted/40 text-muted-foreground uppercase tracking-wider">Practice</span>
                </div>
                <p className="text-2xl lg:text-3xl font-bold font-mono text-muted-foreground tabular-nums leading-none">
                  ${wallet?.demo_balance?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                </p>
                <p className="text-[10px] text-muted-foreground/60 mt-2 uppercase tracking-wider">Risk-free Trading</p>
              </div>
            </div>
          </div>

          {/* KYC Requirement Gate */}
          {profile && profile.kyc_status !== 'verified' && (
            <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center shrink-0">
                  <Shield className="w-6 h-6 text-yellow-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground mb-1">KYC Required for Withdrawals</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    You can make deposits without KYC, but withdrawals require KYC verification. Complete it now to enable withdrawals.
                  </p>
                  <Button size="sm" onClick={() => navigate('/kyc')} className="gap-2">
                    <Shield className="w-4 h-4" /> Complete KYC Now
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Risk Warning */}
          <div className="flex items-start gap-3 p-3 rounded-xl bg-destructive/5 border border-destructive/10">
            <div className="w-8 h-8 rounded-xl bg-destructive/8 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-4 h-4 text-destructive" />
            </div>
            <p className="text-[11px] text-destructive/70 leading-relaxed">
              <strong>Risk Warning:</strong> Trading involves substantial risk. Never deposit more than you can afford to lose.
            </p>
          </div>

          {/* Crypto Payment Status Button */}
          <button
            onClick={() => navigate('/crypto-status')}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-accent/5 border border-accent/15 hover:bg-accent/10 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-accent/10 border border-accent/10 flex items-center justify-center">
                <Bitcoin className="w-4 h-4 text-accent-foreground" />
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-foreground">Crypto Payment Status</p>
                <p className="text-[11px] text-muted-foreground">Track your crypto deposit progress</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>

          {/* Deposit/Withdraw Tabs */}
          <div className="rounded-2xl border border-border/15 bg-card/40 backdrop-blur-sm overflow-hidden">
            <Tabs defaultValue="deposit" className="w-full">
              <div className="p-3 pb-0 lg:p-6 lg:pb-0">
                <TabsList className="grid w-full grid-cols-2 bg-background/40 border border-border/10 rounded-xl h-11">
                  <TabsTrigger value="deposit" className="flex items-center gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    <ArrowDownLeft className="w-4 h-4" />
                    Deposit
                  </TabsTrigger>
                  <TabsTrigger value="withdraw" className="flex items-center gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                    <ArrowUpRight className="w-4 h-4" />
                    Withdraw
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="deposit" className="p-4 lg:p-6 space-y-4 mt-0">
                {/* Payment Method Selection - Horizontal Row List */}
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 block">Select Payment Gateway</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {paymentSettings && paymentSettings.nowpaybd_enabled && (
                      <button
                        onClick={() => { setDepositMethod('nowpaybd'); setSelectedManualGateway(null); }}
                        className={`group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                          depositMethod === 'nowpaybd' && !selectedManualGateway
                            ? 'bg-primary/15 ring-2 ring-primary shadow-[0_0_12px_hsl(var(--primary)/0.15)]' 
                            : 'bg-background/30 hover:bg-muted/15'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0 overflow-hidden">
                          {paymentSettings?.icon_url ? (
                            <img src={paymentSettings.icon_url} alt="NowPayBD" className="w-7 h-7 rounded object-contain" />
                          ) : (
                            <CreditCard className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">NowPayBD</p>
                          <p className="text-[11px] text-muted-foreground">Min. ${paymentSettings?.min_deposit || 10}.00</p>
                        </div>
                        {depositMethod === 'nowpaybd' && !selectedManualGateway ? (
                          <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    )}
                    {nagadSettings && nagadSettings.enabled && (
                      <button
                        onClick={() => { setDepositMethod('nagad'); setSelectedManualGateway(null); }}
                        className={`group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                          depositMethod === 'nagad' && !selectedManualGateway
                            ? 'bg-primary/15 ring-2 ring-primary shadow-[0_0_12px_hsl(var(--primary)/0.15)]' 
                            : 'bg-background/30 hover:bg-muted/15'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-orange-500/15 flex items-center justify-center shrink-0 overflow-hidden">
                          {nagadSettings?.icon_url ? (
                            <img src={nagadSettings.icon_url} alt="Nagad" className="w-7 h-7 rounded object-contain" />
                          ) : (
                            <Smartphone className="w-5 h-5 text-orange-400" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">Nagad</p>
                          <p className="text-[11px] text-muted-foreground">Min. ৳{nagadSettings?.min_deposit || 100}.00</p>
                        </div>
                        {depositMethod === 'nagad' && !selectedManualGateway ? (
                          <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    )}
                    {nowPaymentsSettings && nowPaymentsSettings.enabled && (
                      <button
                        onClick={() => { setDepositMethod('nowpayments'); setSelectedManualGateway(null); }}
                        className={`group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                          depositMethod === 'nowpayments' && !selectedManualGateway
                            ? 'bg-primary/15 ring-2 ring-primary shadow-[0_0_12px_hsl(var(--primary)/0.15)]' 
                            : 'bg-background/30 hover:bg-muted/15'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0 overflow-hidden">
                          {nowPaymentsSettings?.icon_url ? (
                            <img src={nowPaymentsSettings.icon_url} alt="NOWPayments" className="w-7 h-7 rounded object-contain" />
                          ) : (
                            <Coins className="w-5 h-5 text-emerald-400" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">NOWPayments</p>
                          <p className="text-[11px] text-muted-foreground">Min. ${nowPaymentsSettings?.min_deposit || 10}.00</p>
                        </div>
                        {depositMethod === 'nowpayments' && !selectedManualGateway ? (
                          <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    )}
                    {blinkPaySettings && blinkPaySettings.enabled && (
                      <button
                        onClick={() => { setDepositMethod('muliwalletpay'); setSelectedManualGateway(null); }}
                        className={`group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                          depositMethod === 'muliwalletpay' && !selectedManualGateway
                            ? 'bg-primary/15 ring-2 ring-primary shadow-[0_0_12px_hsl(var(--primary)/0.15)]' 
                            : 'bg-background/30 hover:bg-muted/15'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-violet-500/15 flex items-center justify-center shrink-0 overflow-hidden">
                          {blinkPaySettings?.icon_url ? (
                            <img src={blinkPaySettings.icon_url} alt="BlinkPay" className="w-7 h-7 rounded object-contain" />
                          ) : (
                            <Zap className="w-5 h-5 text-violet-400" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">BlinkPay</p>
                          <p className="text-[11px] text-muted-foreground">Min. ${blinkPaySettings?.min_deposit || 10}.00</p>
                        </div>
                        {depositMethod === 'muliwalletpay' && !selectedManualGateway ? (
                          <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    )}
                    {ajkerPaySettings && ajkerPaySettings.enabled && (
                      <button
                        onClick={() => { setDepositMethod('ajkerpay'); setSelectedManualGateway(null); }}
                        className={`group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                          depositMethod === 'ajkerpay' && !selectedManualGateway
                            ? 'bg-primary/15 ring-2 ring-primary shadow-[0_0_12px_hsl(var(--primary)/0.15)]' 
                            : 'bg-background/30 hover:bg-muted/15'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-teal-500/15 flex items-center justify-center shrink-0 overflow-hidden">
                          {ajkerPaySettings?.icon_url ? (
                            <img src={ajkerPaySettings.icon_url} alt="AjkerPay" className="w-7 h-7 rounded object-contain" />
                          ) : (
                            <CreditCard className="w-5 h-5 text-teal-400" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">AjkerPay</p>
                          <p className="text-[11px] text-muted-foreground">Min. ${ajkerPaySettings?.min_deposit || 10}</p>
                        </div>
                        {depositMethod === 'ajkerpay' && !selectedManualGateway ? (
                          <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    )}
                    {/* Manual/Custom Gateways from Admin */}
                    {manualGateways?.map((gw) => (
                      <button
                        key={gw.id}
                        onClick={() => { setDepositMethod('manual'); setSelectedManualGateway(gw.id); setNetwork(gw.network); }}
                        className={`group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                          selectedManualGateway === gw.id
                            ? 'bg-primary/15 ring-2 ring-primary shadow-[0_0_12px_hsl(var(--primary)/0.15)]' 
                            : 'bg-background/30 hover:bg-muted/15'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center shrink-0 overflow-hidden">
                          {gw.icon_url ? (
                            <img src={gw.icon_url} alt={gw.name} className="w-7 h-7 rounded object-contain" />
                          ) : (
                            <Bitcoin className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{gw.name}</p>
                          <p className="text-[11px] text-muted-foreground">Min. ${gw.min_deposit.toFixed(2)}</p>
                        </div>
                        {selectedManualGateway === gw.id ? (
                          <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                  {availableAutoGateways.length === 0 && (!manualGateways || manualGateways.length === 0) && (
                    <div className="mt-3 rounded-xl border border-border/40 bg-muted/25 p-3 text-xs text-muted-foreground">
                      No active deposit gateway available right now.
                    </div>
                  )}
                </div>

                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Amount {depositMethod === 'nagad' ? '(BDT)' : '(USD)'}</Label>
                  <Input
                    type="number"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="100"
                    min={
                      depositMethod === 'nagad' 
                        ? (nagadSettings?.min_deposit || 100) 
                        : depositMethod === 'nowpayments'
                        ? (nowPaymentsSettings?.min_deposit || 10)
                        : depositMethod === 'muliwalletpay'
                        ? (blinkPaySettings?.min_deposit || 10)
                        : depositMethod === 'ajkerpay'
                        ? (ajkerPaySettings?.min_deposit || 10)
                        : (paymentSettings?.min_deposit || 10)
                    }
                    max={
                      depositMethod === 'nagad' 
                        ? (nagadSettings?.max_deposit || 50000) 
                        : depositMethod === 'nowpayments'
                        ? (nowPaymentsSettings?.max_deposit || 10000)
                        : depositMethod === 'muliwalletpay'
                        ? (blinkPaySettings?.max_deposit || 10000)
                        : depositMethod === 'ajkerpay'
                        ? (ajkerPaySettings?.max_deposit || 50000)
                        : (paymentSettings?.max_deposit || 10000)
                    }
                    className="mt-1 rounded-xl"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {depositMethod === 'nagad' 
                      ? `Min: BDT ${nagadSettings?.min_deposit || 100} • Max: BDT ${nagadSettings?.max_deposit || 50000}`
                      : depositMethod === 'nowpayments'
                      ? `Min: $${nowPaymentsSettings?.min_deposit || 10} • Max: $${nowPaymentsSettings?.max_deposit || 10000}`
                      : depositMethod === 'muliwalletpay'
                      ? `Min: $${blinkPaySettings?.min_deposit || 10} • Max: $${blinkPaySettings?.max_deposit || 10000}`
                      : depositMethod === 'ajkerpay'
                      ? `Min: $${ajkerPaySettings?.min_deposit || 10} • Max: $${ajkerPaySettings?.max_deposit || 50000}${depositAmount && !isNaN(parseFloat(depositAmount)) ? ` • ≈ ৳${Math.round(parseFloat(depositAmount) * (ajkerPaySettings?.usd_to_bdt_rate || 128))} BDT` : ''}`
                      : `Min: $${paymentSettings?.min_deposit || 10} • Max: $${paymentSettings?.max_deposit || 10000}`
                    }
                  </p>
                </div>

                {depositMethod === 'nowpaybd' && paymentSettings?.nowpaybd_enabled && (
                  <>
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/15">
                      <div className="flex items-center gap-2 mb-2">
                        <CreditCard className="w-5 h-5 text-primary" />
                        <span className="text-sm font-medium text-foreground">Pay with NowPayBD</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        You'll be redirected to NowPayBD to complete your payment securely. 
                        Supports bKash, Nagad, Rocket, and other local payment methods.
                      </p>
                    </div>
                    <Button onClick={handleNowPayBDDeposit} className="w-full gap-2 rounded-xl h-11 shadow-lg shadow-primary/20" disabled={submitting}>
                      {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Processing...</> : <>Pay with NowPayBD<ExternalLink className="w-4 h-4" /></>}
                    </Button>
                  </>
                )}

                {depositMethod === 'nagad' && nagadSettings?.enabled && (
                  <>
                    <div className="p-4 rounded-xl bg-orange-500/5 border border-orange-500/15">
                      <div className="flex items-center gap-2 mb-2">
                        <Smartphone className="w-5 h-5 text-orange-500" />
                        <span className="text-sm font-medium text-foreground">Pay with Nagad</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        You'll be redirected to Nagad to complete your payment securely using your Nagad mobile wallet.
                      </p>
                    </div>
                    <Button onClick={handleNagadDeposit} className="w-full gap-2 rounded-xl h-11 bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20" disabled={submitting}>
                      {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Processing...</> : <>Pay with Nagad<ExternalLink className="w-4 h-4" /></>}
                    </Button>
                  </>
                )}

                {depositMethod === 'nowpayments' && nowPaymentsSettings?.enabled && (
                  <>
                    <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/15">
                      <div className="flex items-center gap-2 mb-2">
                        <Coins className="w-5 h-5 text-amber-500" />
                        <span className="text-sm font-medium text-foreground">Pay with Cryptocurrency</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Pay securely with Bitcoin, Ethereum, USDT, and 100+ other cryptocurrencies via NOWPayments.
                      </p>
                    </div>
                    <Button onClick={handleNowPaymentsDeposit} className="w-full gap-2 rounded-xl h-11 bg-amber-500 hover:bg-amber-600 shadow-lg shadow-amber-500/20" disabled={submitting}>
                      {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Processing...</> : <>Pay with Crypto<ExternalLink className="w-4 h-4" /></>}
                    </Button>
                  </>
                )}

                {depositMethod === 'muliwalletpay' && blinkPaySettings?.enabled && (
                  <>
                    <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/15">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-5 h-5 text-violet-500" />
                        <span className="text-sm font-medium text-foreground">Pay with BlinkPay</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Pay securely with USDT, TRX, BNB, TON and other cryptocurrencies via BlinkPay. Supports TRON, BSC, TON and Sui networks.
                      </p>
                    </div>
                    <Button onClick={handleBlinkPayDeposit} className="w-full gap-2 rounded-xl h-11 bg-violet-500 hover:bg-violet-600 shadow-lg shadow-violet-500/20" disabled={submitting}>
                      {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Processing...</> : <>Pay with BlinkPay<ExternalLink className="w-4 h-4" /></>}
                    </Button>
                  </>
                )}

                {depositMethod === 'ajkerpay' && ajkerPaySettings?.enabled && (
                  <>
                    <div className="p-4 rounded-xl bg-teal-500/5 border border-teal-500/15">
                      <div className="flex items-center gap-2 mb-2">
                        <CreditCard className="w-5 h-5 text-teal-500" />
                        <span className="text-sm font-medium text-foreground">Pay with AjkerPay</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Pay securely with bKash, Nagad, Rocket, and other Bangladeshi payment methods via AjkerPay.
                      </p>
                    </div>
                    <Button onClick={handleAjkerPayDeposit} className="w-full gap-2 rounded-xl h-11 bg-teal-500 hover:bg-teal-600 shadow-lg shadow-teal-500/20" disabled={submitting}>
                      {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />Processing...</> : <>Pay with AjkerPay<ExternalLink className="w-4 h-4" /></>}
                    </Button>
                  </>
                )}


                {depositMethod === 'manual' && selectedManualGateway && (() => {
                  const gw = manualGateways?.find(g => g.id === selectedManualGateway);
                  if (!gw) return null;
                  return (
                    <>
                      {/* Header */}
                      <div className="flex items-center gap-3 pb-3 border-b border-border/30">
                        <button onClick={() => { setSelectedManualGateway(null); setDepositMethod(null); }} className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors">
                          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
                        </button>
                        <h3 className="text-base font-semibold text-foreground">
                          Deposit ${depositAmount || '0.00'} via {gw.name} ({gw.network})
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Warning notices */}
                        <div className="space-y-2">
                          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-muted/40 border border-border/30">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <p className="text-xs text-muted-foreground">Only {gw.network} {gw.name}. Do not send other coins — they will be lost.</p>
                          </div>
                          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-muted/40 border border-border/30">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <p className="text-xs text-muted-foreground">A new address is generated for each transaction. Do not reuse.</p>
                          </div>
                          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-muted/40 border border-border/30">
                            <Shield className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <p className="text-xs text-muted-foreground">Make sure your payment covers network fees.</p>
                          </div>
                        </div>

                        {/* QR Code + Address */}
                        <div className="p-4 rounded-xl bg-muted/30 border border-border/50 space-y-4">
                          <div className="flex flex-col items-center gap-4">
                            {/* QR with gateway icon */}
                            <div className="relative p-2.5 bg-white rounded-xl shrink-0">
                              <QRCodeSVG
                                value={gw.wallet_address}
                                size={140}
                                level="H"
                                bgColor="#ffffff"
                                fgColor="#000000"
                              />
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-9 h-9 rounded-lg bg-white p-0.5 shadow-md flex items-center justify-center">
                                  {gw.icon_url ? (
                                    <img src={gw.icon_url} alt={gw.name} className="w-7 h-7 rounded object-contain" />
                                  ) : (
                                    <Bitcoin className="w-6 h-6 text-amber-500" />
                                  )}
                                </div>
                              </div>
                            </div>
                            {/* Amount + Address */}
                            <div className="space-y-1.5 text-center">
                              {gw.exchange_rate && gw.exchange_rate > 0 && gw.exchange_rate !== 1 ? (
                                <p className="text-xs text-muted-foreground">
                                  Transfer <span className="font-bold text-foreground">{(parseFloat(depositAmount || '0') * gw.exchange_rate).toFixed(gw.exchange_rate < 0.01 ? 6 : 2)} {gw.currency}</span> (${depositAmount || '0'} USD) to address
                                </p>
                              ) : (
                                <p className="text-xs text-muted-foreground">To complete the payment transfer <span className="font-bold text-foreground">{depositAmount || '0'} {gw.currency || 'USD'}</span> to address</p>
                              )}
                              <p className="text-sm font-mono font-semibold text-foreground break-all">{gw.wallet_address}</p>
                            </div>
                          </div>

                          {/* Copy buttons */}
                          <div className="flex gap-2">
                            <Button
                              variant="default"
                              size="sm"
                              className="flex-1 rounded-xl"
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  gw.exchange_rate && gw.exchange_rate > 0 && gw.exchange_rate !== 1
                                    ? (parseFloat(depositAmount || '0') * gw.exchange_rate).toFixed(gw.exchange_rate < 0.01 ? 6 : 2)
                                    : (depositAmount || '0')
                                );
                                toast.success('Amount copied!');
                              }}
                            >
                              <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy amount
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              className="flex-1 rounded-xl"
                              onClick={() => copyAddress(gw.wallet_address)}
                            >
                              <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy Address
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Transaction Hash Input */}
                      <div>
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Transaction ID / Hash</Label>
                        <Input
                          value={txHash}
                          onChange={(e) => setTxHash(e.target.value)}
                          placeholder="Enter your TRX hash after sending payment"
                          className="mt-1.5 rounded-xl font-mono text-xs"
                        />
                        <p className="text-[11px] text-muted-foreground mt-1">Paste your transaction hash so admin can verify your deposit.</p>
                      </div>

                      <Button onClick={handleCryptoDeposit} className="w-full rounded-xl h-11 shadow-lg shadow-primary/20" disabled={submitting || !txHash.trim()}>
                        {submitting ? 'Submitting...' : 'Submit Deposit Request'}
                      </Button>
                    </>
                  );
                })()}
              </TabsContent>

              <TabsContent value="withdraw" className="p-4 lg:p-6 space-y-4 mt-0">
                {/* Withdrawal Method Selection */}
                {withdrawalMethods && withdrawalMethods.length > 0 && !selectedWithdrawMethod && (
                  <>
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 block">Select Withdrawal Method</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {withdrawalMethods.map((method) => (
                        <button
                          key={method.id}
                          onClick={() => { setSelectedWithdrawMethod(method.id); setWithdrawFormData({}); }}
                          className="group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 bg-background/30 hover:bg-primary/15 hover:ring-2 hover:ring-primary hover:shadow-[0_0_12px_hsl(var(--primary)/0.15)] text-left"
                        >
                          {method.icon_url ? (
                            <img src={method.icon_url} alt={method.name} className="w-10 h-10 rounded-lg object-contain bg-muted/30" />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                              <ArrowUpRight className="w-5 h-5 text-primary" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{method.name}</p>
                            <p className="text-[11px] text-muted-foreground">{method.currency} • {method.min_amount} - {method.max_amount}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Selected Method Form */}
                {selectedWithdrawMethod && (() => {
                  const method = withdrawalMethods?.find(m => m.id === selectedWithdrawMethod);
                  if (!method) return null;
                  const fixedCharge = method.fixed_charge || 0;
                  const percentCharge = method.percent_charge || 0;
                  const amount = parseFloat(withdrawAmount) || 0;
                  const totalCharge = fixedCharge + (amount * percentCharge / 100);
                  const receivable = Math.max(0, amount - totalCharge);

                  return (
                    <>
                      {/* Header */}
                      <div className="flex items-center gap-3 pb-3 border-b border-border/30">
                        <button onClick={() => { setSelectedWithdrawMethod(null); setWithdrawFormData({}); }} className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors">
                          <ChevronLeft className="w-5 h-5 text-muted-foreground" />
                        </button>
                        <h3 className="text-base font-semibold text-foreground">
                          Withdraw via {method.name}
                        </h3>
                      </div>

                      {/* Instruction */}
                      {method.instruction && (
                        <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                          <p className="text-xs text-foreground/80 whitespace-pre-wrap">{method.instruction}</p>
                        </div>
                      )}

                      {/* Amount */}
                      <div>
                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Amount ({method.currency})</Label>
                        <Input
                          type="number"
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          placeholder={String(method.min_amount)}
                          min={method.min_amount}
                          max={method.max_amount}
                          className="mt-1 rounded-xl"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Available: ${wallet?.real_balance?.toFixed(2) || '0.00'} • Range: {method.min_amount} - {method.max_amount} {method.currency}
                        </p>
                      </div>

                      {/* Charge Info */}
                      {(fixedCharge > 0 || percentCharge > 0) && amount > 0 && (
                        <div className="p-3 rounded-xl bg-muted/30 border border-border/30 space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">Amount</span>
                            <span className="text-foreground font-mono">{amount.toFixed(2)} {method.currency}</span>
                          </div>
                          {fixedCharge > 0 && (
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Fixed Charge</span>
                              <span className="text-destructive font-mono">-{fixedCharge} {method.currency}</span>
                            </div>
                          )}
                          {percentCharge > 0 && (
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Percent Charge ({percentCharge}%)</span>
                              <span className="text-destructive font-mono">-{(amount * percentCharge / 100).toFixed(4)} {method.currency}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-xs pt-1 border-t border-border/30">
                            <span className="text-muted-foreground font-medium">You'll Receive</span>
                            <span className="text-foreground font-mono font-bold">{receivable.toFixed(4)} {method.currency}</span>
                          </div>
                        </div>
                      )}

                      {/* Dynamic User Fields */}
                      {method.user_fields.map((field) => (
                        <div key={field.id}>
                          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            {field.label} {field.required !== false && '*'}
                          </Label>
                          {field.type === 'text' && (
                            <Input
                              value={(withdrawFormData[field.id] as string) || ''}
                              onChange={(e) => setWithdrawFormData({ ...withdrawFormData, [field.id]: e.target.value })}
                              placeholder={field.label}
                              className="mt-1 rounded-xl"
                            />
                          )}
                          {field.type === 'textarea' && (
                            <Textarea
                              value={(withdrawFormData[field.id] as string) || ''}
                              onChange={(e) => setWithdrawFormData({ ...withdrawFormData, [field.id]: e.target.value })}
                              placeholder={field.label}
                              className="mt-1 rounded-xl"
                              rows={3}
                            />
                          )}
                          {field.type === 'select' && (
                            <SelectUI value={(withdrawFormData[field.id] as string) || ''} onValueChange={(v) => setWithdrawFormData({ ...withdrawFormData, [field.id]: v })}>
                              <SelectTriggerUI className="mt-1 rounded-xl">
                                <SelectValueUI placeholder={field.label} />
                              </SelectTriggerUI>
                              <SelectContentUI>
                                {field.options?.map((opt) => (
                                  <SelectItemUI key={opt} value={opt}>{opt}</SelectItemUI>
                                ))}
                              </SelectContentUI>
                            </SelectUI>
                          )}
                          {field.type === 'checkbox' && field.options && field.options.length > 0 ? (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {field.options.map((opt) => {
                                const raw = withdrawFormData[field.id];
                                const selectedOpts = (typeof raw === 'string' ? raw : '').split(',').filter(Boolean);
                                const isChecked = selectedOpts.includes(opt);
                                return (
                                  <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                    <Checkbox
                                      checked={isChecked}
                                      onCheckedChange={(v) => {
                                        let updated: string[];
                                        if (v) {
                                          updated = [...selectedOpts, opt];
                                        } else {
                                          updated = selectedOpts.filter(o => o !== opt);
                                        }
                                        setWithdrawFormData({ ...withdrawFormData, [field.id]: updated.join(',') });
                                      }}
                                    />
                                    <span className="text-sm text-muted-foreground">{opt}</span>
                                  </label>
                                );
                              })}
                            </div>
                          ) : field.type === 'checkbox' ? (
                            <div className="flex items-center gap-2 mt-2">
                              <Checkbox
                                checked={!!withdrawFormData[field.id]}
                                onCheckedChange={(v) => setWithdrawFormData({ ...withdrawFormData, [field.id]: !!v })}
                              />
                              <span className="text-sm text-muted-foreground">{field.label}</span>
                            </div>
                          ) : null}
                        </div>
                      ))}

                      <div className="p-3 rounded-xl bg-warning/5 border border-warning/15">
                        <p className="text-xs text-warning/80">
                          <strong>Note:</strong> The withdrawal amount will be immediately deducted from your balance. 
                          If rejected by admin, the funds will be refunded automatically.
                        </p>
                      </div>

                      <Button 
                        onClick={handleWithdraw} 
                        className="w-full rounded-xl h-11 shadow-lg shadow-primary/20" 
                        disabled={submitting || (wallet?.real_balance || 0) < method.min_amount}
                      >
                        {submitting ? 'Submitting...' : 'Request Withdrawal'}
                      </Button>
                    </>
                  );
                })()}

                {/* Fallback: No methods configured - show legacy form */}
                {(!withdrawalMethods || withdrawalMethods.length === 0) && (
                  <>
                    <div>
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Amount (USD)</Label>
                      <Input
                        type="number"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder="100"
                        min="10"
                        className="mt-1 rounded-xl"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Available: ${wallet?.real_balance?.toFixed(2) || '0.00'} • Min: $10
                      </p>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Network</Label>
                      <div className="flex gap-2 mt-2">
                        {['TRC20', 'ERC20'].map((n) => (
                          <button
                            key={n}
                            onClick={() => setNetwork(n)}
                            className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all border ${
                              network === n 
                                ? 'bg-primary/15 text-primary border-primary/30' 
                                : 'bg-muted/30 text-muted-foreground hover:text-foreground border-transparent'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Your Wallet Address</Label>
                      <Input
                        type="text"
                        value={withdrawAddress}
                        onChange={(e) => setWithdrawAddress(e.target.value)}
                        placeholder={network === 'TRC20' ? 'T...' : '0x...'}
                        className="mt-1 rounded-xl"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-warning/5 border border-warning/15">
                      <p className="text-xs text-warning/80">
                        <strong>Note:</strong> The withdrawal amount will be immediately deducted from your balance. 
                        If rejected by admin, the funds will be refunded automatically.
                      </p>
                    </div>

                    <Button 
                      onClick={handleWithdraw} 
                      className="w-full rounded-xl h-11 shadow-lg shadow-primary/20" 
                      disabled={submitting || (wallet?.real_balance || 0) < 10}
                    >
                      {submitting ? 'Submitting...' : 'Request Withdrawal'}
                    </Button>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Transaction History */}
          <div className="rounded-lg border border-border/30 bg-card overflow-hidden">
            <div className="flex items-center justify-between px-4 lg:px-5 py-3 border-b border-border/30 bg-muted/10">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground tracking-tight">Transaction History</h3>
                {transactions.length > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted/40 text-muted-foreground">{transactions.length}</span>
                )}
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">Recent Activity</span>
            </div>

            {loadingTx ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-12 h-12 rounded-lg bg-muted/20 border border-border/30 flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-5 h-5 text-muted-foreground/60" />
                </div>
                <p className="text-sm font-medium text-foreground">No transactions yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Your deposits and withdrawals will appear here</p>
              </div>
            ) : (
              <div className="divide-y divide-border/20">
                {transactions.map((tx) => {
                  const isDeposit = tx.type === 'deposit';
                  return (
                    <button
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="w-full flex items-center justify-between px-4 lg:px-5 py-3 hover:bg-muted/15 transition-colors text-left group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                          isDeposit ? 'bg-success/10 border-success/25' : 'bg-destructive/10 border-destructive/25'
                        }`}>
                          {isDeposit
                            ? <ArrowDownLeft className="w-4 h-4 text-success" />
                            : <ArrowUpRight className="w-4 h-4 text-destructive" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm text-foreground capitalize">{tx.type}</p>
                            <span className="text-[10px] font-mono text-muted-foreground/70 uppercase">{getPaymentMethodLabel(tx.payment_method)}</span>
                          </div>
                          <p className="text-[11px] text-muted-foreground/70 font-mono mt-0.5">
                            {new Date(tx.created_at).toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                        <p className={`font-bold font-mono text-sm tabular-nums ${
                          isDeposit ? 'text-success' : 'text-destructive'
                        }`}>
                          {isDeposit ? '+' : '−'}${tx.amount.toFixed(2)}
                        </p>
                        {getStatusBadge(tx.status)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Transaction Details Dialog */}
          {selectedTx && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4" onClick={() => setSelectedTx(null)}>
              <div className="w-full max-w-md rounded-2xl border border-border/15 bg-card/95 backdrop-blur-xl p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      selectedTx.type === 'deposit' ? 'bg-emerald-500/15' : 'bg-red-500/15'
                    }`}>
                      {selectedTx.type === 'deposit'
                        ? <ArrowDownLeft className="w-5 h-5 text-emerald-400" />
                        : <ArrowUpRight className="w-5 h-5 text-red-400" />
                      }
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground capitalize">{selectedTx.type}</h3>
                      <div className="flex items-center gap-1.5">
                        {getStatusIcon(selectedTx.status)}
                        <span className="text-xs capitalize text-muted-foreground">{selectedTx.status}</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setSelectedTx(null)} className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors">
                    <XCircle className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>

                {/* Amount */}
                <div className="text-center py-3 rounded-xl bg-muted/20 border border-border/30">
                  <p className={`text-2xl font-bold font-mono ${
                    selectedTx.type === 'deposit' ? 'text-emerald-400' : 'text-foreground'
                  }`}>
                    {selectedTx.type === 'deposit' ? '+' : '-'}${selectedTx.amount.toFixed(2)}
                  </p>
                </div>

                {/* Details Grid */}
                <div className="space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Transaction ID</span>
                    <span className="text-foreground font-mono text-xs max-w-[180px] truncate">{selectedTx.id}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Date</span>
                    <span className="text-foreground">{new Date(selectedTx.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Method</span>
                    <span className="text-foreground">{getPaymentMethodLabel(selectedTx.payment_method)}</span>
                  </div>
                  {selectedTx.network && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Network</span>
                      <span className="text-foreground">{selectedTx.network}</span>
                    </div>
                  )}
                  {selectedTx.wallet_address && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Details</span>
                      <span className="text-foreground text-xs max-w-[200px] truncate text-right">{selectedTx.wallet_address}</span>
                    </div>
                  )}
                  {selectedTx.external_transaction_id && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">TX Hash</span>
                      <span className="text-foreground font-mono text-xs max-w-[180px] truncate">{selectedTx.external_transaction_id}</span>
                    </div>
                  )}
                  {selectedTx.processed_at && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Processed</span>
                      <span className="text-foreground">{new Date(selectedTx.processed_at).toLocaleString()}</span>
                    </div>
                  )}
                  {selectedTx.admin_note && (
                    <div className="pt-2 border-t border-border/30">
                      <p className="text-xs text-muted-foreground mb-1">Admin Note</p>
                      <p className="text-sm text-foreground bg-muted/20 rounded-lg p-2">{selectedTx.admin_note}</p>
                    </div>
                  )}
                </div>

                <Button variant="outline" className="w-full rounded-xl" onClick={() => setSelectedTx(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default WalletPage;
