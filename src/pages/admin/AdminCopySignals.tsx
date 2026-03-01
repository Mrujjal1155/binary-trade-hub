import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Zap, CreditCard } from 'lucide-react';
import { useAdminCopySignals } from '@/hooks/useCopySignals';
import { format } from 'date-fns';
import { Textarea } from '@/components/ui/textarea';

const AdminCopySignals: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { plans, signals, tradingPlans, isLoading, createSignal, deleteSignal, createPlan, deletePlan } = useAdminCopySignals();

  const [signalDialogOpen, setSignalDialogOpen] = useState(false);
  const [planDialogOpen, setPlanDialogOpen] = useState(false);

  const [signalForm, setSignalForm] = useState({
    plan_id: '',
    trader_name: '',
    signal_time: '',
    expire_minutes: 30,
    expected_result: 'win',
    expected_profit_min: 1,
    expected_profit_max: 5,
    description: '',
  });

  const [planForm, setPlanForm] = useState({
    name: '7 Days Premium',
    duration_days: 7,
    price: 5,
  });

  if (authLoading) {
    return <div className="min-h-screen admin-layout flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-admin-primary border-t-transparent rounded-full" />
    </div>;
  }
  if (!isAuthenticated || !isAdmin) return <Navigate to="/admin/login" />;

  const handleSelectPlan = (planId: string) => {
    const tp = tradingPlans.find(p => p.id === planId);
    setSignalForm(prev => ({
      ...prev,
      plan_id: planId,
      trader_name: tp?.trader_name || '',
    }));
  };

  const handleCreateSignal = async () => {
    if (!signalForm.plan_id || !signalForm.signal_time) return;
    await createSignal({
      plan_id: signalForm.plan_id,
      trader_name: signalForm.trader_name,
      signal_time: new Date(signalForm.signal_time).toISOString(),
      expire_minutes: signalForm.expire_minutes,
      expected_result: signalForm.expected_result,
      expected_profit_min: signalForm.expected_profit_min,
      expected_profit_max: signalForm.expected_profit_max,
      description: signalForm.description || null,
    } as any);
    setSignalDialogOpen(false);
    setSignalForm({ plan_id: '', trader_name: '', signal_time: '', expire_minutes: 30, expected_result: 'win', expected_profit_min: 1, expected_profit_max: 5, description: '' });
  };

  const handleCreatePlan = async () => {
    await createPlan(planForm as any);
    setPlanDialogOpen(false);
  };

  return (
    <div className="min-h-screen admin-layout flex">
      <AdminSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={`flex-1 transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <div className="p-4 lg:p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold admin-gradient-text">Copy Trade Signals</h1>
            <p className="text-admin-muted-foreground">Manage premium signals and subscription plans</p>
          </div>

          <Tabs defaultValue="signals">
            <TabsList>
              <TabsTrigger value="signals">
                <Zap className="w-4 h-4 mr-1" /> Signals
              </TabsTrigger>
              <TabsTrigger value="plans">
                <CreditCard className="w-4 h-4 mr-1" /> Plans
              </TabsTrigger>
            </TabsList>

            {/* Signals Tab */}
            <TabsContent value="signals" className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={() => setSignalDialogOpen(true)} className="admin-primary-btn">
                  <Plus className="w-4 h-4 mr-2" /> Add Signal
                </Button>
              </div>

              {/* Desktop Table */}
              <Card className="hidden md:block">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Trader</TableHead>
                        <TableHead>Signal Time</TableHead>
                        <TableHead>Expire</TableHead>
                        <TableHead>Result</TableHead>
                        <TableHead>Profit</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {signals.map(signal => (
                        <TableRow key={signal.id}>
                          <TableCell className="font-medium">{signal.trader_name}</TableCell>
                          <TableCell>{format(new Date(signal.signal_time), 'MMM dd, HH:mm')}</TableCell>
                          <TableCell>{signal.expire_minutes}m</TableCell>
                          <TableCell>
                            <Badge variant={signal.expected_result === 'win' ? 'default' : 'destructive'} className={signal.expected_result === 'win' ? 'bg-success/20 text-success border-0' : ''}>
                              {signal.expected_result}
                            </Badge>
                          </TableCell>
                          <TableCell>{signal.expected_profit_min}%-{signal.expected_profit_max}%</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" onClick={() => deleteSignal(signal.id)}>
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {signals.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-8">No signals yet</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {signals.length === 0 && (
                  <Card>
                    <CardContent className="p-6 text-center text-muted-foreground text-sm">No signals yet</CardContent>
                  </Card>
                )}
                {signals.map(signal => (
                  <Card key={signal.id} className="border-border/50">
                    <CardContent className="p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{signal.trader_name}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant={signal.expected_result === 'win' ? 'default' : 'destructive'} className={signal.expected_result === 'win' ? 'bg-success/20 text-success border-0 text-[10px]' : 'text-[10px]'}>
                            {signal.expected_result}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteSignal(signal.id)}>
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="text-center p-1.5 bg-muted/30 rounded">
                          <p className="text-muted-foreground">Time</p>
                          <p className="font-semibold">{format(new Date(signal.signal_time), 'MMM dd, HH:mm')}</p>
                        </div>
                        <div className="text-center p-1.5 bg-muted/30 rounded">
                          <p className="text-muted-foreground">Expire</p>
                          <p className="font-semibold">{signal.expire_minutes}m</p>
                        </div>
                        <div className="text-center p-1.5 bg-muted/30 rounded">
                          <p className="text-muted-foreground">Profit</p>
                          <p className="font-semibold text-success">{signal.expected_profit_min}%-{signal.expected_profit_max}%</p>
                        </div>
                      </div>
                      {signal.description && (
                        <p className="text-xs text-muted-foreground">{signal.description}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Plans Tab */}
            <TabsContent value="plans" className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={() => setPlanDialogOpen(true)} className="admin-primary-btn">
                  <Plus className="w-4 h-4 mr-2" /> Add Plan
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.map(plan => (
                  <Card key={plan.id}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{plan.name}</p>
                        <p className="text-sm text-muted-foreground">{plan.duration_days} days — ${plan.price}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => deletePlan(plan.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
                {plans.length === 0 && (
                  <Card className="col-span-full">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No subscription plans. Create one to get started.
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Create Signal Dialog */}
      <Dialog open={signalDialogOpen} onOpenChange={setSignalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Signal</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Copy Trading Plan</Label>
              <Select value={signalForm.plan_id} onValueChange={handleSelectPlan}>
                <SelectTrigger><SelectValue placeholder="Select trader" /></SelectTrigger>
                <SelectContent>
                  {tradingPlans.map(tp => (
                    <SelectItem key={tp.id} value={tp.id}>{tp.trader_name} ({tp.trader_id})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Signal Time</Label>
              <Input type="datetime-local" value={signalForm.signal_time} onChange={e => setSignalForm(prev => ({ ...prev, signal_time: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Expire (minutes)</Label>
                <Input type="number" value={signalForm.expire_minutes} onChange={e => setSignalForm(prev => ({ ...prev, expire_minutes: parseInt(e.target.value) || 30 }))} />
              </div>
              <div className="space-y-2">
                <Label>Expected Result</Label>
                <Select value={signalForm.expected_result} onValueChange={v => setSignalForm(prev => ({ ...prev, expected_result: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="win">Win</SelectItem>
                    <SelectItem value="loss">Loss</SelectItem>
                    <SelectItem value="uncertain">Uncertain</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Min Profit %</Label>
                <Input type="number" value={signalForm.expected_profit_min} onChange={e => setSignalForm(prev => ({ ...prev, expected_profit_min: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="space-y-2">
                <Label>Max Profit %</Label>
                <Input type="number" value={signalForm.expected_profit_max} onChange={e => setSignalForm(prev => ({ ...prev, expected_profit_max: parseFloat(e.target.value) || 0 }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea value={signalForm.description} onChange={e => setSignalForm(prev => ({ ...prev, description: e.target.value }))} placeholder="e.g. Strong buy signal based on market trend" />
            </div>
            <Button className="w-full" onClick={handleCreateSignal}>Create Signal</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Plan Dialog */}
      <Dialog open={planDialogOpen} onOpenChange={setPlanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Subscription Plan</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Plan Name</Label>
              <Input value={planForm.name} onChange={e => setPlanForm(prev => ({ ...prev, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Duration (days)</Label>
                <Input type="number" value={planForm.duration_days} onChange={e => setPlanForm(prev => ({ ...prev, duration_days: parseInt(e.target.value) || 7 }))} />
              </div>
              <div className="space-y-2">
                <Label>Price ($)</Label>
                <Input type="number" value={planForm.price} onChange={e => setPlanForm(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))} />
              </div>
            </div>
            <Button className="w-full" onClick={handleCreatePlan}>Create Plan</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCopySignals;
