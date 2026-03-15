import React, { useState, useEffect, useMemo } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, Globe, Zap, Wallet, Trophy, Info } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

import AppSidebar from '@/components/dashboard/AppSidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';
import { Users, TrendingUp, Clock, Shield, AlertTriangle, ChevronRight, DollarSign, Timer, CheckCircle2 } from 'lucide-react';
import { useCopyTrading, CopyTradingPlan, CopyInvestment } from '@/hooks/useCopyTrading';
import { useTrading } from '@/contexts/TradingContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import CopyTradeDetailsDialog from '@/components/copytrading/CopyTradeDetailsDialog';

// Mini Performance Chart Component - uses stored performance_data if available
const MiniPerformanceChart: React.FC<{
  planId: string;
  roi: number;
  performanceData?: number[];
}> = ({
  planId,
  roi,
  performanceData
}) => {
  const data = useMemo(() => {
    // Use stored performance data if available
    if (performanceData && performanceData.length > 0) {
      return performanceData.map((value, index) => ({
        day: index,
        value
      }));
    }

    // Fallback to generated data for backwards compatibility
    const seed = planId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const fallbackData = [];
    let value = 100;
    for (let i = 0; i < 30; i++) {
      const random = Math.sin(seed * (i + 1)) * 0.5 + 0.5;
      const change = (random - 0.45) * 5 + (roi > 0 ? 0.3 : -0.3);
      value = Math.max(50, value + change);
      fallbackData.push({
        day: i,
        value: parseFloat(value.toFixed(2))
      });
    }

    // Ensure the trend matches the ROI direction
    if (roi > 0 && fallbackData[fallbackData.length - 1].value < fallbackData[0].value) {
      fallbackData.forEach((d, i) => d.value = 100 + i * roi / 30);
    } else if (roi < 0 && fallbackData[fallbackData.length - 1].value > fallbackData[0].value) {
      fallbackData.forEach((d, i) => d.value = 100 + i * roi / 30);
    }
    return fallbackData;
  }, [planId, roi, performanceData]);
  const isPositive = roi >= 0;
  // Calculate Y domain to amplify small differences visually
  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal;
  const padding = range < 1 ? 2 : range * 0.15;
  const yDomain = [minVal - padding, maxVal + padding];

  return <div className="h-12 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{
        top: 2,
        right: 0,
        left: 0,
        bottom: 0
      }}>
          <defs>
            <linearGradient id={`gradient-${planId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} stopOpacity={0.3} />
              <stop offset="100%" stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis domain={yDomain} hide />
          <Area type="monotone" dataKey="value" stroke={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} strokeWidth={1.5} fill={`url(#gradient-${planId})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>;
};
const CopyTrading: React.FC = () => {
  const {
    isAuthenticated,
    isLoading: authLoading,
    wallet,
    user,
    refreshWallet
  } = useAuth();
  const {
    isDemo,
    setIsDemo
  } = useTrading();
  const {
    plans,
    investments,
    isLoading,
    createInvestment,
    fetchInvestments
  } = useCopyTrading();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<CopyTradingPlan | null>(null);
  const [investAmount, setInvestAmount] = useState('');
  const [selectedDuration, setSelectedDuration] = useState<number>(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedInvestment, setSelectedInvestment] = useState<CopyInvestment | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  // Deep-link: auto-open trader dialog from ?trader=plan_id
  useEffect(() => {
    const traderId = searchParams.get('trader');
    if (traderId && plans.length > 0) {
      const plan = plans.find((p) => p.id === traderId);
      if (plan) {
        handleCopy(plan);
        // Clear the query param
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, plans]);

  // Poll for investment updates and process completed investments
  useEffect(() => {
    const processAndFetch = async () => {
      // Call edge function to process any completed investments
      try {
        await supabase.functions.invoke('process-copy-investments');
      } catch (e) {

        // Silently ignore errors
      }await fetchInvestments();
      await refreshWallet();
    };

    // Initial call
    processAndFetch();
    const interval = setInterval(processAndFetch, 5000);
    return () => clearInterval(interval);
  }, []);
  if (authLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  const handleCopy = (plan: CopyTradingPlan) => {
    setSelectedPlan(plan);
    setInvestAmount(plan.min_investment.toString());
    const durations = plan.allowed_durations && plan.allowed_durations.length > 0 
      ? plan.allowed_durations 
      : [plan.duration_seconds];
    setSelectedDuration(durations[0]);
    setDialogOpen(true);
  };
  const handleConfirmInvestment = async () => {
    if (!selectedPlan || !user) return;
    const amount = parseFloat(investAmount);
    if (isNaN(amount) || amount < selectedPlan.min_investment || amount > selectedPlan.max_investment) {
      toast.error(`Amount must be between $${selectedPlan.min_investment} and $${selectedPlan.max_investment}`);
      return;
    }
    const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
    if (amount > balance) {
      toast.error('Insufficient balance');
      return;
    }
    setProcessing(true);
    try {
      // Calculate end time using selected duration
      const endsAt = new Date();
      endsAt.setSeconds(endsAt.getSeconds() + selectedDuration);

      // Use database function for atomic balance deduction and investment creation
      const {
        data,
        error
      } = await supabase.rpc('create_copy_investment', {
        p_user_id: user.id,
        p_plan_id: selectedPlan.id,
        p_amount: amount,
        p_is_demo: isDemo,
        p_ends_at: endsAt.toISOString()
      });
      if (error) throw error;

      // Refresh wallet to update UI balance immediately
      await refreshWallet();
      toast.success(`Successfully started copying ${selectedPlan.trader_name}`);
      setDialogOpen(false);
      fetchInvestments();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setProcessing(false);
    }
  };
  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds} seconds`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`;
    return `${Math.floor(seconds / 86400)} days`;
  };
  const getTimeRemaining = (endsAt: string) => {
    const now = new Date().getTime();
    const end = new Date(endsAt).getTime();
    const diff = end - now;
    if (diff <= 0) return 'Completed';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff % (1000 * 60 * 60) / (1000 * 60));
    const seconds = Math.floor(diff % (1000 * 60) / 1000);
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };
  const getCountryFlag = (code: string | null) => {
    if (!code) return <Globe className="w-4 h-4 text-muted-foreground" />;
    const lc = code.toLowerCase();
    return (
      <img
        src={`https://flagcdn.com/w40/${lc}.png`}
        alt={code}
        className="w-5 h-5 rounded-full object-cover border border-background"
        onError={(e) => {(e.target as HTMLImageElement).style.display = 'none';}} />);


  };
  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'low':
        return <Shield className="w-4 h-4 text-success" />;
      case 'medium':
        return <Shield className="w-4 h-4 text-amber-500" />;
      case 'high':
        return <AlertTriangle className="w-4 h-4 text-destructive" />;
      default:
        return null;
    }
  };
  const activeInvestments = investments.filter((inv) => inv.status === 'active');
  const completedInvestments = investments.filter((inv) => inv.status === 'completed');
  return <div className="min-h-screen bg-background">
      <PageSEO title="Copy Trading" description="Copy top traders automatically and earn passive profits on Bitoria Option." path="/copy-trading" breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Copy Trading', path: '/copy-trading' }]} />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />




      {/* Mobile Layout */}
      <div className="lg:hidden pb-20 pt-16">
        <main className="px-3 py-4 space-y-4">
          {/* Header: Balance Switch */}
          <div className="flex items-center gap-2">
            {/* Balance Display with Switch */}
            <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm rounded-xl px-2.5 py-2 border border-border/40 flex-1 min-w-0">
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">
                  {isDemo ? 'Demo' : 'Real'}
                </span>
                <span className="text-sm font-bold text-foreground truncate">
                  ${(isDemo ? wallet?.demo_balance ?? 0 : wallet?.real_balance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0 ml-auto">
                <span className={`text-[9px] font-semibold ${!isDemo ? 'text-success' : 'text-muted-foreground/50'}`}>R</span>
                <Switch
                checked={isDemo}
                onCheckedChange={(checked) => setIsDemo(checked)}
                className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-success scale-75" />
              
                <span className={`text-[9px] font-semibold ${isDemo ? 'text-primary' : 'text-muted-foreground/50'}`}>D</span>
              </div>
            </div>

            {/* Leaderboard Button */}
            <button
            onClick={() => navigate('/top')}
            className="relative flex items-center gap-1.5 px-3 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0">
            
              <Trophy className="w-3.5 h-3.5" />
              Top
            </button>

            {/* Signals Button */}
            <button
            onClick={() => navigate('/copy-signals')}
            className="relative flex items-center gap-1.5 px-3 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0">
            
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
              <Zap className="w-3.5 h-3.5" />
              Signals
            </button>
          </div>

          {/* Refund Notice Banner */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20">
            <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-300/90 leading-relaxed">
              <strong className="text-emerald-400">Refund Policy:</strong> Users who purchase <strong>Signal Premium</strong> and copy trade will receive a <strong>full amount refund</strong> if the copy trade results in a loss.
            </p>
          </div>

          <Tabs defaultValue="traders" className="w-full">
            <TabsList className="w-full bg-secondary/50 mb-4 h-11 p-1 grid grid-cols-3">
              <TabsTrigger value="traders" className="text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground min-h-[36px]">
                Traders
              </TabsTrigger>
              <TabsTrigger value="active" className="text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground min-h-[36px]">
                Active ({activeInvestments.length})
              </TabsTrigger>
              <TabsTrigger value="history" className="text-xs sm:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground min-h-[36px]">
                History
              </TabsTrigger>
            </TabsList>

            <TabsContent value="traders" className="space-y-3 mt-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {plans.filter((p) => p.is_active).map((plan) => <Card key={plan.id} className="overflow-hidden border-border/50 hover:border-primary/50 transition-all active:scale-[0.99] touch-manipulation">
                    <CardContent className="p-0">
                      {/* Compact Header */}
                      <div className="p-3 border-b border-border/50">
                        <div className="flex items-center gap-3">
                          <div className="relative flex-shrink-0">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-lg font-bold overflow-hidden">
                              {plan.profile_image_url ? <img src={plan.profile_image_url} className="w-full h-full object-cover" alt={plan.trader_name} /> : plan.trader_name.charAt(0)}
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5">
                              {getCountryFlag(plan.country_code)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-semibold text-sm truncate">{plan.trader_name}</h3>
                              {getRiskIcon(plan.risk_level)}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">ID: {plan.trader_id}</p>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Users className="w-3 h-3" />
                              {plan.followers_count.toLocaleString()}
                            </div>
                          </div>
                          {/* Quick ROI Badge */}
                          <div className={`px-2 py-1 rounded-md text-xs font-bold ${plan.roi_percentage >= 0 ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                            {plan.roi_percentage >= 0 ? '+' : ''}{plan.roi_percentage}%
                          </div>
                        </div>
                      </div>

                      {/* Compact Stats Row */}
                      <div className="grid grid-cols-3 gap-0 border-b border-border/50 bg-muted/20">
                        <div className="p-2 text-center border-r border-border/50">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">7D</p>
                          <p className={`text-xs font-semibold ${plan.pnl_7d >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {plan.pnl_7d >= 0 ? '+' : ''}{plan.pnl_7d}%
                          </p>
                        </div>
                        <div className="p-2 text-center border-r border-border/50">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">MDD</p>
                          <p className="text-xs font-semibold text-amber-500">{plan.mdd_percentage}%</p>
                        </div>
                        <div className="p-2 text-center">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Duration</p>
                          <p className="text-xs font-semibold">{formatDuration(plan.duration_seconds)}</p>
                        </div>
                      </div>

                      {/* Mini Chart */}
                      <div className="px-3 py-2 border-b border-border/50">
                        <MiniPerformanceChart planId={plan.id} roi={plan.roi_percentage} performanceData={plan.performance_data} />
                      </div>

                      {/* Compact Info + Action */}
                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-muted-foreground">Expected Profit</span>
                            <span className="text-[9px] bg-gradient-to-r from-sky-500 to-blue-600 text-white px-1.5 py-0.5 rounded font-semibold tracking-wide shadow-sm">AI Prediction</span>
                          </div>
                          <span className="text-success font-semibold">
                            {plan.profit_type === 'fixed' ? `${plan.fixed_profit_percentage}% - ${plan.fixed_profit_percentage + 1}%` : `${plan.random_profit_min}% - ${plan.random_profit_max}%`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Entry Amount</span>
                          <span className="font-semibold">${plan.min_investment} - ${plan.max_investment}</span>
                        </div>
                        <Button className="w-full h-10 text-sm mt-2" onClick={() => handleCopy(plan)}>
                          Copy Trader
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>)}

                {plans.filter((p) => p.is_active).length === 0 && <Card className="col-span-full">
                    <CardContent className="p-6 text-center text-muted-foreground text-sm">
                      No master traders available at the moment
                    </CardContent>
                  </Card>}
              </div>
            </TabsContent>

            <TabsContent value="active" className="space-y-3 mt-0">
              {activeInvestments.map((inv) => <Card key={inv.id} className="border-border/50 overflow-hidden">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="w-9 h-9">
                          <AvatarImage src={inv.plan?.profile_image_url || ''} alt={inv.plan?.trader_name} />
                          <AvatarFallback className="bg-primary/20 font-bold text-sm">
                            {inv.plan?.trader_name?.charAt(0) || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{inv.plan?.trader_name}</p>
                          <p className="text-xs text-muted-foreground">
                            ${inv.amount.toFixed(2)} • <span className={inv.is_demo ? 'text-amber-500' : 'text-success'}>{inv.is_demo ? 'Demo' : 'Real'}</span>
                          </p>
                        </div>
                      </div>
                      {getTimeRemaining(inv.ends_at) === 'Completed' ? <Badge className="bg-success/20 text-success text-xs px-2 py-1">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Done
                        </Badge> : <Badge className="bg-primary/20 text-primary text-xs px-2 py-1 animate-pulse">
                          <Timer className="w-3 h-3 mr-1" />
                          {getTimeRemaining(inv.ends_at)}
                        </Badge>}
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-muted-foreground">Expected Profit</span>
                          <span className="text-[9px] sm:text-[10px] bg-gradient-to-r from-sky-500 to-blue-600 text-white px-1.5 py-0.5 rounded font-semibold tracking-wide shadow-sm">AI Prediction</span>
                        </div>
                        <span className="text-success font-semibold">
                          {inv.plan?.profit_type === 'fixed' ? `+${inv.plan.fixed_profit_percentage}% - +${inv.plan.fixed_profit_percentage + 1}%` : `+${inv.plan?.random_profit_min}% - +${inv.plan?.random_profit_max}%`}
                        </span>
                      </div>
                      <Progress value={Math.min(100, Math.max(0, (new Date().getTime() - new Date(inv.started_at).getTime()) / (new Date(inv.ends_at).getTime() - new Date(inv.started_at).getTime()) * 100))} className="h-2" />
                    </div>
                  </CardContent>
                </Card>)}

              {activeInvestments.length === 0 && <Card className="border-border/50">
                  <CardContent className="p-6 text-center text-muted-foreground text-sm">
                    <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                      <TrendingUp className="w-6 h-6 text-muted-foreground/50" />
                    </div>
                    No active investments. Start copying a trader!
                  </CardContent>
                </Card>}
            </TabsContent>

            <TabsContent value="history" className="space-y-3 mt-0">
              {completedInvestments.map((inv) => <Card key={inv.id} className="cursor-pointer border-border/50 hover:border-primary/50 transition-all active:scale-[0.99] touch-manipulation" onClick={() => {
              setSelectedInvestment(inv);
              setDetailsDialogOpen(true);
            }}>
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex-shrink-0">
                          <Avatar className="w-9 h-9">
                            <AvatarImage src={inv.plan?.profile_image_url || ''} alt={inv.plan?.trader_name} />
                            <AvatarFallback className={`font-bold text-xs ${inv.profit && inv.profit >= 0 ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                              {inv.plan?.trader_name?.charAt(0) || '?'}
                            </AvatarFallback>
                          </Avatar>
                          <span className="absolute -bottom-0.5 -right-0.5">
                            {getCountryFlag(inv.plan?.country_code ?? null)}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{inv.plan?.trader_name}</p>
                          <p className="text-xs text-muted-foreground">
                            ${inv.amount.toFixed(2)} • <span className={inv.is_demo ? 'text-amber-500' : 'text-success'}>{inv.is_demo ? 'Demo' : 'Real'}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`font-bold text-sm ${inv.profit && inv.profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {inv.profit && inv.profit >= 0 ? '+' : ''}${inv.profit?.toFixed(2) || '0.00'}
                        </p>
                        <p className="text-[10px] text-muted-foreground flex items-center justify-end gap-1">
                          {inv.profit_percentage?.toFixed(1)}%
                          <ChevronRight className="w-3 h-3" />
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>)}

              {completedInvestments.length === 0 && <Card className="border-border/50">
                  <CardContent className="p-6 text-center text-muted-foreground text-sm">
                    <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                      <Clock className="w-6 h-6 text-muted-foreground/50" />
                    </div>
                    No completed investments yet
                  </CardContent>
                </Card>}
            </TabsContent>
          </Tabs>
        </main>
        
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Copy Trading</h1>
              <p className="text-muted-foreground">Follow expert traders and earn profits automatically</p>
            </div>
            <div className="flex items-center gap-3">
              <button
              onClick={() => navigate('/top')}
              className="relative flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0">
              
                <Trophy className="w-4 h-4" />
                Leaderboard
              </button>
              <button
              onClick={() => navigate('/copy-signals')}
              className="relative flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0">
              
                <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
                <Zap className="w-4 h-4" />
                Signals
              </button>
              <div className="inline-flex items-center bg-secondary/50 rounded-lg p-0.5 gap-0.5">
              <button
                onClick={() => setIsDemo(false)}
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                !isDemo ?
                'bg-success text-success-foreground shadow-sm' :
                'text-muted-foreground hover:text-foreground'}`
                }>
                
                Real: ${(wallet?.real_balance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </button>
              <button
                onClick={() => setIsDemo(true)}
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                isDemo ?
                'bg-primary text-primary-foreground shadow-sm' :
                'text-muted-foreground hover:text-foreground'}`
                }>
                
                Demo: ${(wallet?.demo_balance ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </button>
              </div>
            </div>
          </div>

          {/* Refund Notice Banner */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20">
            <Info className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-sm text-emerald-300/90 leading-relaxed">
              <strong className="text-emerald-400">Refund Policy:</strong> Users who purchase <strong>Signal Premium</strong> and copy trade will receive a <strong>full amount refund</strong> if the copy trade results in a loss.
            </p>
          </div>

          <Tabs defaultValue="traders">
            <TabsList className="mb-4">
              <TabsTrigger value="traders">Master Traders</TabsTrigger>
              <TabsTrigger value="active">Active ({activeInvestments.length})</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="traders" className="space-y-4">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.filter((p) => p.is_active).map((plan) => <Card key={plan.id} className="overflow-hidden hover:border-primary/50 transition-colors">
                    <CardContent className="p-0">
                      <div className="p-4 border-b border-border">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-xl font-bold overflow-hidden">
                              {plan.profile_image_url ? <img src={plan.profile_image_url} className="w-full h-full object-cover" alt={plan.trader_name} /> : plan.trader_name.charAt(0)}
                            </div>
                            <span className="absolute -bottom-1 -right-1">
                              {getCountryFlag(plan.country_code)}
                            </span>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold">{plan.trader_name}</h3>
                              {getRiskIcon(plan.risk_level)}
                            </div>
                            <p className="text-sm text-muted-foreground">ID: {plan.trader_id}</p>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Users className="w-3 h-3" />
                              {plan.followers_count.toLocaleString()} followers
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-0 border-b border-border">
                        <div className="p-3 text-center border-r border-border">
                          <p className="text-xs text-muted-foreground">7D PnL</p>
                          <p className={`font-semibold ${plan.pnl_7d >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {plan.pnl_7d >= 0 ? '+' : ''}{plan.pnl_7d}%
                          </p>
                        </div>
                        <div className="p-3 text-center border-r border-border">
                          <p className="text-xs text-muted-foreground">ROI</p>
                          <p className={`font-semibold ${plan.roi_percentage >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {plan.roi_percentage >= 0 ? '+' : ''}{plan.roi_percentage}%
                          </p>
                        </div>
                        <div className="p-3 text-center">
                          <p className="text-xs text-muted-foreground">MDD</p>
                          <p className="font-semibold text-warning">
                            {plan.mdd_percentage}%
                          </p>
                        </div>
                      </div>

                      <div className="px-4 py-2 border-b border-border">
                        <p className="text-xs text-muted-foreground mb-1">30D Performance</p>
                        <MiniPerformanceChart planId={plan.id} roi={plan.roi_percentage} performanceData={plan.performance_data} />
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-muted-foreground">Expected Profit</span>
                            <span className="text-[9px] sm:text-[10px] bg-gradient-to-r from-sky-500 to-blue-600 text-white px-1.5 py-0.5 rounded font-semibold tracking-wide shadow-sm">AI Prediction</span>
                          </div>
                          <span className="text-success font-semibold">
                            {plan.profit_type === 'fixed' ? `${plan.fixed_profit_percentage}% - ${plan.fixed_profit_percentage + 1}%` : `${plan.random_profit_min}% - ${plan.random_profit_max}%`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Max Duration</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(plan.duration_seconds)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Entry Amount </span>
                          <span>${plan.min_investment} - ${plan.max_investment}</span>
                        </div>
                      </div>

                      <div className="p-4 pt-0">
                        <Button className="w-full" onClick={() => handleCopy(plan)}>
                          Copy Trader
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>)}
              </div>
            </TabsContent>

            <TabsContent value="active" className="space-y-4">
              {activeInvestments.length === 0 ? <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No active investments
                  </CardContent>
                </Card> : activeInvestments.map((inv) => <Card key={inv.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={inv.plan?.profile_image_url || ''} alt={inv.plan?.trader_name} />
                            <AvatarFallback className="bg-primary/20 font-bold">
                              {inv.plan?.trader_name?.charAt(0) || '?'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold">{inv.plan?.trader_name}</p>
                            <p className="text-sm text-muted-foreground">
                              ${inv.amount.toFixed(2)} • {inv.is_demo ? 'Demo' : 'Real'}
                            </p>
                          </div>
                        </div>
                        <Badge className="bg-primary/20 text-primary">
                          <Timer className="w-3 h-3 mr-1" />
                          {getTimeRemaining(inv.ends_at)}
                        </Badge>
                      </div>
                      <Progress value={Math.max(0, Math.min(100, (new Date().getTime() - new Date(inv.started_at).getTime()) / (new Date(inv.ends_at).getTime() - new Date(inv.started_at).getTime()) * 100))} />
                    </CardContent>
                  </Card>)}
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              {completedInvestments.length === 0 ? <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No completed investments
                  </CardContent>
                </Card> : completedInvestments.map((inv) => <Card key={inv.id} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => {
              setSelectedInvestment(inv);
              setDetailsDialogOpen(true);
            }}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="relative flex-shrink-0">
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={inv.plan?.profile_image_url || ''} alt={inv.plan?.trader_name} />
                              <AvatarFallback className={`font-bold text-sm ${inv.profit && inv.profit >= 0 ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                                {inv.plan?.trader_name?.charAt(0) || '?'}
                              </AvatarFallback>
                            </Avatar>
                            <span className="absolute -bottom-0.5 -right-0.5">
                              {getCountryFlag(inv.plan?.country_code ?? null)}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold">{inv.plan?.trader_name}</p>
                            <p className="text-sm text-muted-foreground">
                              ${inv.amount.toFixed(2)} • {inv.is_demo ? 'Demo' : 'Real'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${inv.profit && inv.profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {inv.profit && inv.profit >= 0 ? '+' : ''}${inv.profit?.toFixed(2) || '0.00'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {inv.profit_percentage?.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>)}
            </TabsContent>
          </Tabs>
        </main>
      </div>

      {/* Investment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy {selectedPlan?.trader_name}</DialogTitle>
          </DialogHeader>
          
          {selectedPlan && <div className="space-y-4">
              {/* Duration Selector */}
              {(() => {
                const durations = selectedPlan.allowed_durations && selectedPlan.allowed_durations.length > 0 
                  ? selectedPlan.allowed_durations 
                  : [selectedPlan.duration_seconds];
                return durations.length > 1 ? (
                  <div className="space-y-2">
                    <Label>Select Duration</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {durations.sort((a, b) => a - b).map((dur) => (
                        <button
                          key={dur}
                          onClick={() => setSelectedDuration(dur)}
                          className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-all border ${
                            selectedDuration === dur
                              ? 'bg-primary text-primary-foreground border-primary shadow-md'
                              : 'bg-secondary/50 text-foreground border-border hover:border-primary/50'
                          }`}
                        >
                          {formatDuration(dur)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null;
              })()}

              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span>{formatDuration(selectedDuration)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-muted-foreground">Expected Profit</span>
                    <span className="text-[9px] sm:text-[10px] bg-gradient-to-r from-sky-500 to-blue-600 text-white px-1.5 py-0.5 rounded font-semibold tracking-wide shadow-sm">AI Prediction</span>
                  </div>
                  <span className="text-success font-semibold">
                    {selectedPlan.profit_type === 'fixed' ? `${selectedPlan.fixed_profit_percentage}% - ${selectedPlan.fixed_profit_percentage + 1}%` : `${selectedPlan.random_profit_min}% - ${selectedPlan.random_profit_max}%`}
                  </span>
                </div>
                {selectedPlan.allow_loss && <div className="flex justify-between">
                    <span className="text-muted-foreground">Risk</span>
                    <span className="text-amber-500">Up to -{selectedPlan.loss_percentage_max}% loss</span>
                  </div>}
              </div>

              <div className="space-y-2">
                <Label>Copy Trade Amount ({isDemo ? 'Demo' : 'Real'})</Label>
                <Input type="number" value={investAmount} onChange={(e) => setInvestAmount(e.target.value)} min={selectedPlan.min_investment} max={selectedPlan.max_investment} />
                <p className="text-sm text-muted-foreground">
                  Min: ${selectedPlan.min_investment} • Max: ${selectedPlan.max_investment}
                </p>
                <p className="text-sm text-muted-foreground">
                  Available: ${(isDemo ? wallet?.demo_balance : wallet?.real_balance)?.toFixed(2) || '0.00'}
                </p>
              </div>

              <div className="p-4 bg-success/5 rounded-lg border border-success/20 space-y-3">
                <div className="flex items-center gap-2 text-success mb-1">
                  <Shield className="w-4 h-4" />
                  <span className="font-semibold text-sm">Secure Copy Trading</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
                  <span>AI-powered trade analysis & risk management</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
                  <span>Verified master trader with proven track record</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
                  <span>Real-time portfolio monitoring & auto settlement</span>
                </div>
              </div>

              <Button className="w-full" onClick={handleConfirmInvestment} disabled={processing}>
                {processing ? 'Processing...' : 'Confirm Copy'}
              </Button>
            </div>}
        </DialogContent>
      </Dialog>

      {/* Copy Trade Details Dialog */}
      <CopyTradeDetailsDialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen} investment={selectedInvestment} />
    </div>;
};
export default CopyTrading;