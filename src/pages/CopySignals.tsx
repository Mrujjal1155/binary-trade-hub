import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import PageSEO from '@/components/PageSEO';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Lock, Clock, Zap, Crown, CheckCircle2 } from 'lucide-react';
import { useCopySignals } from '@/hooks/useCopySignals';
import { format } from 'date-fns';

const CopySignals: React.FC = () => {
  const { isAuthenticated, isLoading: authLoading, wallet } = useAuth();
  const { plans, subscription, isSubscribed, signals, isLoading, subscribe } = useCopySignals();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [subDialogOpen, setSubDialogOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [, setTick] = useState(0);

  // Tick every second for live countdown
  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  if (authLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>;
  }
  if (!isAuthenticated) return <Navigate to="/login" />;

  const handleSubscribe = async (planId: string) => {
    setProcessing(true);
    const success = await subscribe(planId);
    if (success) setSubDialogOpen(false);
    setProcessing(false);
  };

  const getSignalStatus = (signalTime: string, expireMinutes: number) => {
    const now = Date.now();
    const start = new Date(signalTime).getTime();
    const end = start + expireMinutes * 60000;
    
    if (now < start) {
      const diff = start - now;
      const hours = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      const countdown = hours > 0 ? `${hours}h ${mins}m ${secs}s` : `${mins}m ${secs}s`;
      return { status: 'pending' as const, countdown, remainingCountdown: '', showButton: true };
    }
    
    if (now >= start && now < end) {
      const remaining = end - now;
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      const remainingCountdown = `${mins}m ${secs}s`;
      return { status: 'running' as const, countdown: '', remainingCountdown, showButton: false };
    }
    
    return { status: 'completed' as const, countdown: '', remainingCountdown: '', showButton: false };
  };

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Copy Trade Signals" description="Get paid copy trade signals from experts" path="/copy-signals" />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      <div className="lg:hidden pb-20 pt-16">
        <main className="px-3 py-4 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <button onClick={() => navigate('/copy-trading')} className="p-2">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold">Copy Trade Signals</h1>
            <div className="w-9" />
          </div>

          {/* Subscription Status */}
          {isSubscribed ? (
            <Card className="border-success/50 bg-success/5">
              <CardContent className="p-3 flex items-center gap-3">
                <Crown className="w-5 h-5 text-success" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-success">Premium Active</p>
                  <p className="text-xs text-muted-foreground">
                    Expires: {subscription ? format(new Date(subscription.expires_at), 'MMM dd, yyyy') : ''}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-primary/50 bg-gradient-to-r from-primary/10 to-primary/5">
              <CardContent className="p-4 text-center space-y-3">
                <Lock className="w-8 h-8 text-primary mx-auto" />
                <h2 className="text-base font-bold">Unlock Premium Signals</h2>
                <p className="text-xs text-muted-foreground">Subscribe to get daily expert copy trade signals with expected profits</p>
                <Button onClick={() => setSubDialogOpen(true)} className="w-full">
                  <Zap className="w-4 h-4 mr-2" />
                  Subscribe Now
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Signals List */}
          {isSubscribed ? (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Today's Signals</h2>
              {signals.length === 0 && (
                <Card>
                  <CardContent className="p-6 text-center text-muted-foreground text-sm">
                    No signals available right now. Check back later!
                  </CardContent>
                </Card>
              )}
              {signals.map(signal => {
                const st = getSignalStatus(signal.signal_time, signal.expire_minutes);
                return (
                <Card key={signal.id} className={`border-border/50 ${st.status === 'completed' ? 'opacity-50' : ''}`}>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-xs font-bold overflow-hidden flex-shrink-0">
                          {signal.profile_image_url ? (
                            <img src={signal.profile_image_url} className="w-full h-full object-cover" alt={signal.trader_name} />
                          ) : (
                            signal.trader_name.charAt(0)
                          )}
                        </div>
                        <span className="font-semibold text-sm">{signal.trader_name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {st.status === 'pending' && (
                          <Badge className="bg-primary/20 text-primary border-0 text-[10px] gap-1">
                            <Clock className="w-3 h-3" />
                            {st.countdown}
                          </Badge>
                        )}
                        {st.status === 'running' && (
                          <Badge className="bg-amber-500/20 text-amber-500 border-0 text-[10px] gap-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Running {st.remainingCountdown}
                          </Badge>
                        )}
                        {st.status === 'completed' && (
                          <Badge className="bg-success/20 text-success border-0 text-[10px] gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="text-center p-1.5 bg-muted/30 rounded">
                        <p className="text-muted-foreground">Time</p>
                        <p className="font-semibold">{format(new Date(signal.signal_time), 'HH:mm')}</p>
                      </div>
                      <div className="text-center p-1.5 bg-muted/30 rounded">
                        <p className="text-muted-foreground">{st.status === 'running' ? 'Status' : 'Window'}</p>
                        <p className={`font-semibold ${st.status === 'running' ? 'text-amber-500' : ''}`}>
                          {st.status === 'running' ? 'Time Up' : `${signal.expire_minutes}m`}
                        </p>
                      </div>
                      <div className="text-center p-1.5 bg-muted/30 rounded">
                        <p className="text-muted-foreground">Profit</p>
                        <p className="font-semibold text-success">{signal.expected_profit_min}%-{signal.expected_profit_max}%</p>
                      </div>
                    </div>
                    {signal.description && (
                      <p className="text-xs text-muted-foreground">{signal.description}</p>
                    )}
                    <Button 
                      className="w-full h-9 text-xs"
                      disabled={!st.showButton}
                      onClick={() => navigate(`/copy-trading?trader=${signal.plan_id}`)}
                    >
                      {st.showButton ? (
                        'Go to Copy Trading'
                      ) : (
                        <><Lock className="w-3.5 h-3.5 mr-1.5" /> Wait for next signal</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Preview</h2>
              {[1, 2, 3].map(i => (
                <Card key={i} className="border-border/50 relative overflow-hidden">
                  <div className="absolute inset-0 backdrop-blur-sm bg-background/80 z-10 flex items-center justify-center">
                    <div className="text-center space-y-1">
                      <Lock className="w-5 h-5 text-muted-foreground mx-auto" />
                      <p className="text-xs text-muted-foreground">Subscribe to view</p>
                    </div>
                  </div>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-3 bg-muted rounded" />
                      <div className="w-12 h-5 bg-muted rounded" />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map(j => (
                        <div key={j} className="h-10 bg-muted/30 rounded" />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Desktop */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <div className="p-6 max-w-3xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/copy-trading')}>
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-2xl font-bold">Copy Trade Signals</h1>
          </div>

          {isSubscribed ? (
            <>
              <Card className="border-success/50 bg-success/5">
                <CardContent className="p-4 flex items-center gap-3">
                  <Crown className="w-6 h-6 text-success" />
                  <div>
                    <p className="font-semibold text-success">Premium Subscription Active</p>
                    <p className="text-sm text-muted-foreground">
                      Valid until {subscription ? format(new Date(subscription.expires_at), 'MMMM dd, yyyy') : ''}
                    </p>
                  </div>
                </CardContent>
              </Card>
              <div className="space-y-3">
                {signals.map(signal => {
                  const st = getSignalStatus(signal.signal_time, signal.expire_minutes);
                  return (
                  <Card key={signal.id} className={st.status === 'completed' ? 'opacity-50' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-sm font-bold overflow-hidden flex-shrink-0">
                            {signal.profile_image_url ? (
                              <img src={signal.profile_image_url} className="w-full h-full object-cover" alt={signal.trader_name} />
                            ) : (
                              signal.trader_name.charAt(0)
                            )}
                          </div>
                          <span className="font-semibold">{signal.trader_name}</span>
                        </div>
                        {st.status === 'pending' && (
                          <Badge className="bg-primary/20 text-primary border-0 gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            Starts in {st.countdown}
                          </Badge>
                        )}
                        {st.status === 'running' && (
                          <Badge className="bg-amber-500/20 text-amber-500 border-0 gap-1.5 animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            Running {st.remainingCountdown}
                          </Badge>
                        )}
                        {st.status === 'completed' && (
                          <Badge className="bg-success/20 text-success border-0 gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Completed
                          </Badge>
                        )}
                      </div>
                      <div className={`grid grid-cols-4 gap-3 text-sm`}>
                        <div>
                          <p className="text-muted-foreground text-xs">Signal Time</p>
                          <p className="font-semibold">{format(new Date(signal.signal_time), 'HH:mm, MMM dd')}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">{st.status === 'running' ? 'Status' : 'Trade Window'}</p>
                          <p className={`font-semibold ${st.status === 'running' ? 'text-amber-500' : ''}`}>
                            {st.status === 'running' ? 'Time Up' : `${signal.expire_minutes} minutes`}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground text-xs">Expected Profit</p>
                          <p className="font-semibold text-success">{signal.expected_profit_min}% - {signal.expected_profit_max}%</p>
                        </div>
                        <div className="flex items-end">
                          <Button 
                            size="sm" 
                            disabled={!st.showButton}
                            onClick={() => navigate(`/copy-trading?trader=${signal.plan_id}`)}
                          >
                            {st.showButton ? (
                              'Copy Now'
                            ) : (
                              <><Lock className="w-3.5 h-3.5 mr-1.5" /> Wait for next signal</>
                            )}
                          </Button>
                        </div>
                      </div>
                      {signal.description && <p className="text-sm text-muted-foreground mt-2">{signal.description}</p>}
                    </CardContent>
                  </Card>
                  );
                })}
                {signals.length === 0 && (
                  <Card><CardContent className="p-8 text-center text-muted-foreground">No signals available right now</CardContent></Card>
                )}
              </div>
            </>
          ) : (
            <Card className="border-primary/50">
              <CardContent className="p-8 text-center space-y-4">
                <Lock className="w-12 h-12 text-primary mx-auto" />
                <h2 className="text-xl font-bold">Subscribe to Premium Signals</h2>
                <p className="text-muted-foreground">Get daily expert signals telling you exactly which traders to copy and when</p>
                <Button size="lg" onClick={() => setSubDialogOpen(true)}>
                  <Zap className="w-5 h-5 mr-2" /> Subscribe Now
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Subscribe Dialog */}
      <Dialog open={subDialogOpen} onOpenChange={setSubDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Choose a Plan</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {plans.map(plan => (
              <Card key={plan.id} className="border-primary/30 hover:border-primary/60 transition-all cursor-pointer">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{plan.name}</p>
                    <p className="text-xs text-muted-foreground">{plan.duration_days} days access</p>
                  </div>
                  <Button
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={processing}
                    size="sm"
                  >
                    ${plan.price}
                  </Button>
                </CardContent>
              </Card>
            ))}
            {plans.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-4">No plans available yet</p>
            )}
            <p className="text-xs text-muted-foreground text-center">
              Balance: ${(wallet?.real_balance ?? 0).toFixed(2)} — Amount will be deducted from your real balance
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CopySignals;
