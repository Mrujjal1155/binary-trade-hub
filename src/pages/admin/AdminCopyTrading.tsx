import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import { 
  Plus, Edit, Trash2, Users, TrendingUp, Clock, DollarSign, 
  Shield, AlertTriangle, CheckCircle, XCircle, Eye, Upload, X,
  RefreshCw, BarChart3, TrendingDown, Activity
} from 'lucide-react';
import { useAdminCopyTrading, CopyTradingPlan } from '@/hooks/useCopyTrading';
import { countries } from '@/data/countries';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  generateTradingStats, 
  formatCompactNumber,
  type StatsGeneratorInput,
  type GeneratedStats 
} from '@/utils/copyTradingStatsGenerator';

// Enhanced Performance Chart Component with day types
const EnhancedPerformanceChart: React.FC<{ 
  data: { day: number; value: number; type: string }[];
  height?: number;
}> = ({ data, height = 120 }) => {
  const lastValue = data[data.length - 1]?.value || 100;
  const isPositive = lastValue >= 100;
  const minValue = Math.min(...data.map(d => d.value));
  const maxValue = Math.max(...data.map(d => d.value));
  
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
          <defs>
            <linearGradient id="enhanced-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop 
                offset="0%" 
                stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                stopOpacity={0.4} 
              />
              <stop 
                offset="100%" 
                stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                stopOpacity={0.05} 
              />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
          <XAxis 
            dataKey="day" 
            hide 
          />
          <YAxis 
            domain={[minValue - 5, maxValue + 5]} 
            hide 
          />
          <ReferenceLine y={100} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" opacity={0.5} />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const point = payload[0].payload;
                return (
                  <div className="bg-popover border border-border rounded px-2 py-1 text-xs shadow-lg">
                    <p className="font-medium">Day {point.day + 1}</p>
                    <p className={point.value >= 100 ? 'text-success' : 'text-destructive'}>
                      {point.value.toFixed(2)}% ({point.type})
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
            strokeWidth={2}
            fill="url(#enhanced-gradient)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

// Mini Performance Chart Component for plan cards
const MiniChart: React.FC<{ planId: string; roi: number; performanceData?: any[] }> = ({ 
  planId, roi, performanceData 
}) => {
  const data = useMemo(() => {
    if (performanceData && performanceData.length > 0) {
      return performanceData;
    }
    // Fallback to generated data
    const seed = planId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const fallbackData = [];
    let value = 100;
    for (let i = 0; i < 30; i++) {
      const random = Math.sin(seed * (i + 1)) * 0.5 + 0.5;
      const change = (random - 0.45) * 5 + (roi > 0 ? 0.3 : -0.3);
      value = Math.max(50, value + change);
      fallbackData.push({ day: i, value: parseFloat(value.toFixed(2)) });
    }
    return fallbackData;
  }, [planId, roi, performanceData]);
  
  const isPositive = roi >= 0;
  
  return (
    <div className="h-10 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`admin-gradient-${planId}`} x1="0" y1="0" x2="0" y2="1">
              <stop 
                offset="0%" 
                stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                stopOpacity={0.3} 
              />
              <stop 
                offset="100%" 
                stopColor={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                stopOpacity={0} 
              />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
            strokeWidth={1.5}
            fill={`url(#admin-gradient-${planId})`}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

const AdminCopyTrading: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const { 
    plans, 
    investments, 
    isLoading, 
    createPlan, 
    updatePlan, 
    deletePlan,
    forceInvestmentResult 
  } = useAdminCopyTrading();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<CopyTradingPlan | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Admin-controlled inputs only
  const [formData, setFormData] = useState({
    trader_name: '',
    trader_id: '',
    profile_image_url: '',
    country_code: 'US',
    duration_seconds: 86400,
    min_investment: 10,
    max_investment: 1000,
    profit_type: 'random' as 'fixed' | 'random',
    fixed_profit_percentage: 10,
    random_profit_min: 5,
    random_profit_max: 20,
    allow_loss: false,
    loss_percentage_max: 10,
    risk_level: 'medium' as 'low' | 'medium' | 'high',
    is_active: true,
    // Admin-controlled display stats
    pnl_7d: 5.0,
    roi_percentage: 50.0,
    mdd_percentage: 10.0,
    sharpe_ratio: 1.5,
    aum: 50000,
    followers_count: 1000,
  });
  
  // Auto-generated performance chart data only
  const [generatedStats, setGeneratedStats] = useState<GeneratedStats | null>(null);
  const [statsSeed, setStatsSeed] = useState<string>('');
  
  // Generate stats whenever admin inputs change
  useEffect(() => {
    const statsInput: StatsGeneratorInput = {
      duration_seconds: formData.duration_seconds,
      profit_type: formData.profit_type,
      fixed_profit_percentage: formData.fixed_profit_percentage,
      random_profit_min: formData.random_profit_min,
      random_profit_max: formData.random_profit_max,
      risk_level: formData.risk_level,
      allow_loss: formData.allow_loss,
      loss_percentage_max: formData.loss_percentage_max,
      seed: statsSeed || formData.trader_id || Date.now().toString(),
    };
    
    const stats = generateTradingStats(statsInput);
    setGeneratedStats(stats);
  }, [
    formData.duration_seconds,
    formData.profit_type,
    formData.fixed_profit_percentage,
    formData.random_profit_min,
    formData.random_profit_max,
    formData.risk_level,
    formData.allow_loss,
    formData.loss_percentage_max,
    statsSeed,
    formData.trader_id,
  ]);

  if (authLoading) {
    return (
      <div className="min-h-screen admin-layout flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-admin-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const resetForm = () => {
    setFormData({
      trader_name: '',
      trader_id: '',
      profile_image_url: '',
      country_code: 'US',
      duration_seconds: 86400,
      min_investment: 10,
      max_investment: 1000,
      profit_type: 'random',
      fixed_profit_percentage: 10,
      random_profit_min: 5,
      random_profit_max: 20,
      allow_loss: false,
      loss_percentage_max: 10,
      risk_level: 'medium',
      is_active: true,
      pnl_7d: parseFloat((Math.random() * 30 + 1).toFixed(2)),
      roi_percentage: parseFloat((Math.random() * 400 + 10).toFixed(2)),
      mdd_percentage: parseFloat((Math.random() * 20 + 1).toFixed(2)),
      sharpe_ratio: parseFloat((Math.random() * 2 + 0.5).toFixed(2)),
      aum: Math.floor(Math.random() * 900000 + 10000),
      followers_count: Math.floor(Math.random() * 50000 + 100),
    });
    setEditingPlan(null);
    setImagePreview(null);
    setStatsSeed(Date.now().toString()); // Generate new stats on reset
  };

  const handleOpenDialog = (plan?: CopyTradingPlan) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        trader_name: plan.trader_name,
        trader_id: plan.trader_id,
        profile_image_url: plan.profile_image_url || '',
        country_code: plan.country_code,
        duration_seconds: plan.duration_seconds,
        min_investment: plan.min_investment,
        max_investment: plan.max_investment,
        profit_type: plan.profit_type,
        fixed_profit_percentage: plan.fixed_profit_percentage,
        random_profit_min: plan.random_profit_min,
        random_profit_max: plan.random_profit_max,
        allow_loss: plan.allow_loss,
        loss_percentage_max: plan.loss_percentage_max,
        risk_level: plan.risk_level,
        is_active: plan.is_active,
        pnl_7d: plan.pnl_7d,
        roi_percentage: plan.roi_percentage,
        mdd_percentage: plan.mdd_percentage,
        sharpe_ratio: plan.sharpe_ratio,
        aum: plan.aum,
        followers_count: plan.followers_count,
      });
      setImagePreview(plan.profile_image_url || null);
      setStatsSeed(plan.id); // Use plan ID as seed for consistent stats
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Image size must be less than 2MB",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `trader_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('copy-trading-profiles')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('copy-trading-profiles')
        .getPublicUrl(fileName);

      setFormData({ ...formData, profile_image_url: publicUrl });
      setImagePreview(publicUrl);

      toast({
        title: "Success",
        description: "Image uploaded successfully",
      });
    } catch (error: any) {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = () => {
    setFormData({ ...formData, profile_image_url: '' });
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!generatedStats) return;
    
    // Convert performance data to simple number array for storage
    const performanceValues = generatedStats.performance_data.map(d => d.value);
    
    // Combine admin inputs with generated stats
    const planData = {
      ...formData,
      pnl_7d: generatedStats.pnl_7d,
      roi_percentage: generatedStats.roi_percentage,
      mdd_percentage: generatedStats.mdd_percentage,
      sharpe_ratio: generatedStats.sharpe_ratio,
      aum: generatedStats.aum,
      followers_count: generatedStats.followers_count,
      performance_data: performanceValues,
    };
    
    if (editingPlan) {
      await updatePlan(editingPlan.id, planData);
    } else {
      await createPlan(planData);
    }
    setDialogOpen(false);
    resetForm();
  };

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return `${Math.floor(seconds / 86400)}d`;
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'low':
        return <Badge className="bg-success/20 text-success">Low</Badge>;
      case 'medium':
        return <Badge className="bg-amber-500/20 text-amber-500">Medium</Badge>;
      case 'high':
        return <Badge className="bg-destructive/20 text-destructive">High</Badge>;
      default:
        return null;
    }
  };

  // No longer using hardcoded countryFlags - using countries data instead


  return (
    <div className="min-h-screen admin-layout flex">
      <AdminSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
      
      <div className={`flex-1 transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <div className="p-4 lg:p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold admin-gradient-text">Copy Trading Plans</h1>
              <p className="text-admin-muted-foreground">Manage master traders and copy trading plans</p>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => handleOpenDialog()} className="admin-primary-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Plan
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingPlan ? 'Edit Plan' : 'Create New Plan'}
                  </DialogTitle>
                </DialogHeader>
                
                <div className="grid gap-4 py-4">
                  {/* Basic Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Trader Name</Label>
                      <Input
                        value={formData.trader_name}
                        onChange={(e) => setFormData({ ...formData, trader_name: e.target.value })}
                        placeholder="Alex Trading Pro"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Trader ID</Label>
                      <Input
                        value={formData.trader_id}
                        onChange={(e) => setFormData({ ...formData, trader_id: e.target.value })}
                        placeholder="ALEX123"
                      />
                    </div>
                  </div>

                  {/* Profile Image Upload + URL */}
                  <div className="space-y-2">
                    <Label>Profile Image</Label>
                    <div className="flex items-center gap-4">
                      {imagePreview ? (
                        <div className="relative">
                          <Avatar className="w-16 h-16">
                            <AvatarImage src={imagePreview} alt="Profile preview" />
                            <AvatarFallback>{formData.trader_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <button
                            type="button"
                            onClick={removeImage}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                          <Upload className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 space-y-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          id="profile-image-upload"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploading}
                        >
                          {isUploading ? 'Uploading...' : 'Upload Image'}
                        </Button>
                        <p className="text-xs text-muted-foreground">Max 2MB, JPG/PNG</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">or</span>
                          <Input
                            placeholder="Paste image URL"
                            value={formData.profile_image_url}
                            onChange={(e) => {
                              setFormData({ ...formData, profile_image_url: e.target.value });
                              setImagePreview(e.target.value || null);
                            }}
                            className="text-xs h-8"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Country</Label>
                      <Select
                        value={formData.country_code}
                        onValueChange={(value) => setFormData({ ...formData, country_code: value })}
                      >
                        <SelectTrigger>
                          <SelectValue>
                            <span className="flex items-center gap-2">
                              <img 
                                src={`https://flagcdn.com/20x15/${formData.country_code.toLowerCase()}.png`} 
                                alt="" 
                                className="w-5 h-4 object-cover rounded-sm"
                              />
                              {countries.find(c => c.code.toUpperCase() === formData.country_code)?.name || formData.country_code}
                            </span>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {countries.map((country) => (
                            <SelectItem key={country.code} value={country.code.toUpperCase()}>
                              <span className="flex items-center gap-2">
                                <img 
                                  src={`https://flagcdn.com/20x15/${country.code}.png`} 
                                  alt="" 
                                  className="w-5 h-4 object-cover rounded-sm"
                                />
                                {country.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Investment Settings */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Duration (seconds)</Label>
                      <Select
                        value={formData.duration_seconds.toString()}
                        onValueChange={(value) => setFormData({ ...formData, duration_seconds: parseInt(value) })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="60">1 Minute</SelectItem>
                          <SelectItem value="300">5 Minutes</SelectItem>
                          <SelectItem value="900">15 Minutes</SelectItem>
                          <SelectItem value="3600">1 Hour</SelectItem>
                          <SelectItem value="7200">2 Hours</SelectItem>
                          <SelectItem value="10800">3 Hours</SelectItem>
                          <SelectItem value="14400">4 Hours</SelectItem>
                          <SelectItem value="18000">5 Hours</SelectItem>
                          <SelectItem value="21600">6 Hours</SelectItem>
                          <SelectItem value="25200">7 Hours</SelectItem>
                          <SelectItem value="28800">8 Hours</SelectItem>
                          <SelectItem value="86400">1 Day</SelectItem>
                          <SelectItem value="604800">7 Days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Min Investment</Label>
                      <Input
                        type="number"
                        value={formData.min_investment}
                        onChange={(e) => setFormData({ ...formData, min_investment: parseFloat(e.target.value) })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Investment</Label>
                      <Input
                        type="number"
                        value={formData.max_investment}
                        onChange={(e) => setFormData({ ...formData, max_investment: parseFloat(e.target.value) })}
                      />
                    </div>
                  </div>

                  {/* Profit Settings */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Profit Type</Label>
                      <Select
                        value={formData.profit_type}
                        onValueChange={(value: 'fixed' | 'random') => setFormData({ ...formData, profit_type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fixed">Fixed Profit</SelectItem>
                          <SelectItem value="random">Random Profit</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.profit_type === 'fixed' ? (
                      <div className="space-y-2">
                        <Label>Fixed Profit %</Label>
                        <Input
                          type="number"
                          value={formData.fixed_profit_percentage}
                          onChange={(e) => setFormData({ ...formData, fixed_profit_percentage: parseFloat(e.target.value) })}
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Min Profit %</Label>
                          <Input
                            type="number"
                            value={formData.random_profit_min}
                            onChange={(e) => setFormData({ ...formData, random_profit_min: parseFloat(e.target.value) })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Max Profit %</Label>
                          <Input
                            type="number"
                            value={formData.random_profit_max}
                            onChange={(e) => setFormData({ ...formData, random_profit_max: parseFloat(e.target.value) })}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Loss Settings */}
                  <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div>
                      <Label>Allow Loss</Label>
                      <p className="text-sm text-muted-foreground">Enable negative profit outcomes</p>
                    </div>
                    <Switch
                      checked={formData.allow_loss}
                      onCheckedChange={(checked) => setFormData({ ...formData, allow_loss: checked })}
                    />
                  </div>

                  {formData.allow_loss && (
                    <div className="space-y-2">
                      <Label>Max Loss %</Label>
                      <Input
                        type="number"
                        value={formData.loss_percentage_max}
                        onChange={(e) => setFormData({ ...formData, loss_percentage_max: parseFloat(e.target.value) })}
                      />
                    </div>
                  )}

                  {/* Risk & Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Risk Level</Label>
                      <Select
                        value={formData.risk_level}
                        onValueChange={(value: 'low' | 'medium' | 'high') => setFormData({ ...formData, risk_level: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low Risk</SelectItem>
                          <SelectItem value="medium">Medium Risk</SelectItem>
                          <SelectItem value="high">High Risk</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                      <Label>Active</Label>
                      <Switch
                        checked={formData.is_active}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                      />
                    </div>
                  </div>

                  {/* Auto-Generated Statistics Preview */}
                  <div className="space-y-4 p-4 border border-border rounded-lg bg-muted/30">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-primary" />
                        <Label className="text-base font-semibold">Auto-Generated Statistics</Label>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setStatsSeed(Date.now().toString())}
                        className="gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Regenerate
                      </Button>
                    </div>
                    
                    <p className="text-xs text-muted-foreground">
                      Statistics are calculated based on duration, profit range, and risk level
                    </p>

                    {generatedStats && (
                      <>
                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className="p-3 bg-background rounded-lg border border-border">
                            <div className="flex items-center gap-1.5 mb-1">
                              <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">7D PnL</span>
                            </div>
                            <p className={`text-lg font-bold ${generatedStats.pnl_7d >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {generatedStats.pnl_7d >= 0 ? '+' : ''}{generatedStats.pnl_7d}%
                            </p>
                          </div>
                          
                          <div className="p-3 bg-background rounded-lg border border-border">
                            <div className="flex items-center gap-1.5 mb-1">
                              <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">ROI</span>
                            </div>
                            <p className={`text-lg font-bold ${generatedStats.roi_percentage >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {generatedStats.roi_percentage >= 0 ? '+' : ''}{generatedStats.roi_percentage}%
                            </p>
                          </div>
                          
                          <div className="p-3 bg-background rounded-lg border border-border">
                            <div className="flex items-center gap-1.5 mb-1">
                              <TrendingDown className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">MDD</span>
                            </div>
                            <p className="text-lg font-bold text-amber-500">
                              {generatedStats.mdd_percentage}%
                            </p>
                          </div>
                          
                          <div className="p-3 bg-background rounded-lg border border-border">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Activity className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">Sharpe Ratio</span>
                            </div>
                            <p className="text-lg font-bold text-foreground">
                              {generatedStats.sharpe_ratio}
                            </p>
                          </div>
                          
                          <div className="p-3 bg-background rounded-lg border border-border">
                            <div className="flex items-center gap-1.5 mb-1">
                              <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">AUM</span>
                            </div>
                            <p className="text-lg font-bold text-foreground">
                              {formatCompactNumber(generatedStats.aum)}
                            </p>
                          </div>
                          
                          <div className="p-3 bg-background rounded-lg border border-border">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Users className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">Followers</span>
                            </div>
                            <p className="text-lg font-bold text-foreground">
                              {generatedStats.followers_count.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* Performance Chart Preview */}
                        <div className="mt-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">30-Day Performance Preview</span>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-success"></span>
                                Profit Days
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-destructive"></span>
                                Loss Days
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-muted-foreground"></span>
                                Flat Days
                              </span>
                            </div>
                          </div>
                          <EnhancedPerformanceChart 
                            data={generatedStats.performance_data} 
                            height={140}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleSubmit}>
                    {editingPlan ? 'Update' : 'Create'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Tabs defaultValue="plans">
            <TabsList>
              <TabsTrigger value="plans">Trading Plans</TabsTrigger>
              <TabsTrigger value="investments">User Investments</TabsTrigger>
            </TabsList>

            <TabsContent value="plans" className="space-y-4">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.map((plan) => (
                  <Card key={plan.id} className="relative">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-xl font-bold">
                            {plan.profile_image_url ? (
                              <img src={plan.profile_image_url} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              plan.trader_name.charAt(0)
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{plan.trader_name}</span>
                              <img src={`https://flagcdn.com/20x15/${plan.country_code.toLowerCase()}.png`} alt="" className="w-5 h-4 object-cover rounded-sm" />
                            </div>
                            <p className="text-sm text-muted-foreground">ID: {plan.trader_id}</p>
                          </div>
                        </div>
                        <Badge variant={plan.is_active ? "default" : "secondary"}>
                          {plan.is_active ? 'Active' : 'Disabled'}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                        <div className="p-2 bg-muted/50 rounded">
                          <p className="text-muted-foreground">Duration</p>
                          <p className="font-medium">{formatDuration(plan.duration_seconds)}</p>
                        </div>
                        <div className="p-2 bg-muted/50 rounded">
                          <p className="text-muted-foreground">Profit Type</p>
                          <p className="font-medium capitalize">{plan.profit_type}</p>
                        </div>
                        <div className="p-2 bg-muted/50 rounded">
                          <p className="text-muted-foreground">Investment</p>
                          <p className="font-medium">${plan.min_investment} - ${plan.max_investment}</p>
                        </div>
                        <div className="p-2 bg-muted/50 rounded">
                          <p className="text-muted-foreground">Profit Range</p>
                          <p className="font-medium text-success">
                            {plan.profit_type === 'fixed' 
                              ? `${plan.fixed_profit_percentage}%`
                              : `${plan.random_profit_min}% - ${plan.random_profit_max}%`
                            }
                          </p>
                        </div>
                      </div>

                      {/* Performance Chart */}
                      <div className="mb-4 p-2 bg-muted/30 rounded">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">30D Performance</span>
                          <span className={`text-xs font-medium ${plan.roi_percentage >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {plan.roi_percentage >= 0 ? '+' : ''}{plan.roi_percentage}%
                          </span>
                        </div>
                        <MiniChart planId={plan.id} roi={plan.roi_percentage} />
                      </div>

                      <div className="flex items-center justify-between mb-4">
                        {getRiskBadge(plan.risk_level)}
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Users className="w-4 h-4" />
                          {plan.followers_count} followers
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1"
                          onClick={() => handleOpenDialog(plan)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => deletePlan(plan.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {plans.length === 0 && (
                  <Card className="col-span-full">
                    <CardContent className="p-8 text-center text-muted-foreground">
                      No copy trading plans yet. Create your first plan!
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="investments" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>User Investments</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Ends At</TableHead>
                        <TableHead>Profit</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {investments.map((inv) => (
                        <TableRow key={inv.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{inv.profile?.full_name || 'Unknown'}</p>
                              <p className="text-sm text-muted-foreground">{inv.profile?.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>{inv.plan?.trader_name}</TableCell>
                          <TableCell>${inv.amount.toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge variant={inv.is_demo ? "secondary" : "default"}>
                              {inv.is_demo ? 'Demo' : 'Real'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              inv.status === 'active' ? 'default' :
                              inv.status === 'completed' ? 'secondary' : 'destructive'
                            }>
                              {inv.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {format(new Date(inv.ends_at), 'MMM d, HH:mm')}
                          </TableCell>
                          <TableCell>
                            {inv.profit !== null ? (
                              <span className={inv.profit >= 0 ? 'text-success' : 'text-destructive'}>
                                {inv.profit >= 0 ? '+' : ''}${inv.profit.toFixed(2)}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {inv.status === 'active' && (
                              <div className="flex gap-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-success border-success"
                                  onClick={() => forceInvestmentResult(inv.id, 'win')}
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive border-destructive"
                                  onClick={() => forceInvestmentResult(inv.id, 'loss')}
                                >
                                  <XCircle className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {investments.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                            No investments yet
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default AdminCopyTrading;
