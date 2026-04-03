import React, { useState, useEffect, useMemo, useCallback } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, Globe, Zap, Wallet, Trophy, Info, ArrowUp } from 'lucide-react';
import BalanceSwitcher from '@/components/BalanceSwitcher';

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
  performanceData?: any[];
}> = ({
  planId,
  roi,
  performanceData
}) => {
  const data = useMemo(() => {
    if (performanceData && performanceData.length > 0) {
      return performanceData.map((item, index) => ({
        day: typeof item === 'object' && item !== null ? (item.day ?? index) : index,
        value: typeof item === 'object' && item !== null ? (item.value ?? item) : (typeof item === 'number' ? item : 100),
      }));
    }

    // Generate unique realistic chart patterns per plan
    let seed = 0;
    for (let k = 0; k < planId.length; k++) {
      seed = ((seed << 5) - seed + planId.charCodeAt(k)) | 0;
    }
    seed = Math.abs(seed) || 1;
    const nextRand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return (seed % 10000) / 10000;
    };

    // Pick a chart pattern type based on seed (0-5)
    const patternType = Math.abs(seed) % 6;
    const points = 60;
    const fallbackData: { day: number; value: number }[] = [];
    let value = 100;

    for (let i = 0; i < points; i++) {
      const t = i / (points - 1); // 0 to 1
      const r = nextRand();
      const r2 = nextRand();

      switch (patternType) {
        case 0: {
          // Steady uptrend with small pullbacks (like image top-left)
          const trend = t * 25;
          const noise = (r - 0.5) * 1.5;
          const pullback = r2 < 0.05 ? -3 : 0;
          value = 100 + trend + noise + pullback;
          break;
        }
        case 1: {
          // Staircase pattern - flat periods then jumps (like image bottom-left/center)
          const steps = Math.floor(t * 5);
          const stepHeight = 4 + nextRand() * 3;
          const base = 100 + steps * stepHeight;
          const micro = (r - 0.5) * 0.8;
          value = base + micro;
          break;
        }
        case 2: {
          // V-shape dip then recovery (like image top-center with red dip)
          const dipCenter = 0.3 + nextRand() * 0.2;
          const dipDepth = 8 + nextRand() * 6;
          const dip = Math.exp(-((t - dipCenter) ** 2) / 0.01) * dipDepth;
          const uptrend = t * 18;
          value = 100 + uptrend - dip + (r - 0.5) * 1.2;
          break;
        }
        case 3: {
          // Exponential growth curve (like image bottom-right)
          const exp = Math.pow(t, 1.8) * 30;
          const noise = (r - 0.5) * 1.5;
          value = 100 + exp + noise;
          break;
        }
        case 4: {
          // Choppy with overall uptrend (like image top with red/green mix)
          const trend = t * 15;
          const chop = Math.sin(t * 12 + seed) * 3;
          const noise = (r - 0.5) * 2.5;
          const spike = r2 < 0.06 ? (nextRand() > 0.5 ? 4 : -4) : 0;
          value = 100 + trend + chop + noise + spike;
          break;
        }
        case 5: {
          // Flat then sudden breakout (like image with flat line then spike)
          if (t < 0.6) {
            value = 100 + (r - 0.5) * 1.2;
          } else {
            const breakout = ((t - 0.6) / 0.4) * 20;
            value = 100 + breakout + (r - 0.5) * 1.5;
          }
          break;
        }
      }

      fallbackData.push({ day: i, value: parseFloat(value.toFixed(2)) });
    }

    // If ROI is negative, invert the chart
    if (roi < 0) {
      const mid = fallbackData.reduce((s, d) => s + d.value, 0) / points;
      fallbackData.forEach(d => {
        d.value = parseFloat((2 * mid - d.value).toFixed(2));
      });
    }

    return fallbackData;
  }, [planId, roi, performanceData]);

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal;
  const padding = range < 1 ? 2 : range * 0.15;
  const yDomain = [minVal - padding, maxVal + padding];

  const baseline = data[0]?.value || 100;
  const isPositive = (data[data.length - 1]?.value || 100) >= baseline;
  const lineColor = isPositive ? '#10b981' : '#ef4444';

  return <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={`grad-${planId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity={0.15} />
              <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis domain={yDomain} hide />
          <Area type="monotone" dataKey="value" stroke={lineColor} strokeWidth={1.5} fill={`url(#grad-${planId})`} dot={false} isAnimationActive={false} />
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
      // Calculate end time
      const endsAt = new Date();
      endsAt.setSeconds(endsAt.getSeconds() + selectedPlan.duration_seconds);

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
            <BalanceSwitcher />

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
                      {/* Header: Avatar + Name + Followers */}
                      <div className="p-3 pb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="relative flex-shrink-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-base font-bold overflow-hidden">
                              {plan.profile_image_url ? <img src={plan.profile_image_url} className="w-full h-full object-cover" alt={plan.trader_name} /> : plan.trader_name.charAt(0)}
                            </div>
                            <span className="absolute -bottom-0.5 -right-0.5">
                              {getCountryFlag(plan.country_code)}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm truncate">{plan.trader_name}</h3>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {plan.followers_count.toLocaleString()}
                              </span>
                              {getRiskIcon(plan.risk_level)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* PNL Value + Chart side by side */}
                      <div className="px-3 pb-1">
                        <p className="text-[10px] text-muted-foreground mb-0.5">30 Days PNL (USD)</p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 min-w-0">
                            <p className={`text-lg font-bold tabular-nums ${plan.pnl_7d >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {plan.aum ? plan.aum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                            </p>
                            <p className={`text-xs ${plan.roi_percentage >= 0 ? 'text-success' : 'text-destructive'}`}>
                              ROI {plan.roi_percentage >= 0 ? '' : ''}{plan.roi_percentage}%
                            </p>
                          </div>
                          <div className="w-24 h-12 flex-shrink-0">
                            <MiniPerformanceChart planId={plan.id} roi={plan.roi_percentage} performanceData={plan.performance_data} />
                          </div>
                        </div>
                      </div>

                      {/* Stats: AUM, MDD, Days */}
                      <div className="px-3 py-2 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">AUM</span>
                          <span className="font-medium tabular-nums">{(plan.aum || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">30 Days MDD</span>
                          <span className="font-medium tabular-nums">{plan.mdd_percentage}%</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Days Leading Trading</span>
                          <span className="font-medium tabular-nums">{Math.floor(plan.duration_seconds / 86400)}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="p-3 pt-1 flex gap-2">
                        <Button variant="outline" className="flex-1 h-9 text-xs font-bold" onClick={() => { setIsDemo(true); handleCopy(plan); }}>
                          Mock
                        </Button>
                        <Button className="flex-1 h-9 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-black" onClick={() => { setIsDemo(false); handleCopy(plan); }}>
                          Copy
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
                        <span className="text-muted-foreground">Status</span>
                        <span className="text-success font-semibold">Running</span>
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
              <BalanceSwitcher />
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
              <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {plans.filter((p) => p.is_active).map((plan) => <Card key={plan.id} className="overflow-hidden hover:border-primary/50 transition-colors">
                    <CardContent className="p-0">
                      {/* Header: Avatar + Name + Followers */}
                      <div className="p-4 pb-2">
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
                            <h3 className="font-semibold text-sm truncate">{plan.trader_name}</h3>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {plan.followers_count.toLocaleString()}
                              </span>
                              {getRiskIcon(plan.risk_level)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* PNL Value + Chart inline */}
                      <div className="px-4 pb-1">
                        <p className="text-xs text-muted-foreground mb-1">30 Days PNL (USD)</p>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <p className={`text-xl font-bold tabular-nums ${plan.pnl_7d >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {plan.aum ? plan.aum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                            </p>
                            <p className={`text-xs mt-0.5 ${plan.roi_percentage >= 0 ? 'text-success' : 'text-destructive'}`}>
                              ROI {plan.roi_percentage}%
                            </p>
                          </div>
                          <div className="w-28 h-14 flex-shrink-0">
                            <MiniPerformanceChart planId={plan.id} roi={plan.roi_percentage} performanceData={plan.performance_data} />
                          </div>
                        </div>
                      </div>

                      {/* Stats rows */}
                      <div className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">AUM</span>
                          <span className="font-medium tabular-nums">{(plan.aum || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">30 Days MDD</span>
                          <span className="font-medium tabular-nums">{plan.mdd_percentage}%</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Days Leading Trading</span>
                          <span className="font-medium tabular-nums">{Math.floor(plan.duration_seconds / 86400)}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="p-4 pt-2 flex gap-2">
                        <Button variant="outline" className="flex-1 h-10 text-sm font-bold" onClick={() => { setIsDemo(true); handleCopy(plan); }}>
                          Mock
                        </Button>
                        <Button className="flex-1 h-10 text-sm font-bold bg-amber-500 hover:bg-amber-600 text-black" onClick={() => { setIsDemo(false); handleCopy(plan); }}>
                          Copy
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
              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span>{formatDuration(selectedPlan.duration_seconds)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Min/Max</span>
                  <span className="font-semibold">${selectedPlan.min_investment} - ${selectedPlan.max_investment}</span>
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

      {/* Back to Top Button */}
      <BackToTopButton />
    </div>;
};

const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-24 right-4 lg:bottom-8 lg:right-8 z-50 w-11 h-11 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 animate-in fade-in slide-in-from-bottom-4"
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
};

export default CopyTrading;