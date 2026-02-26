import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Settings, Radio, Activity, DollarSign, Gauge, Save, Loader2, Power, Zap, Turtle, Rocket, Sliders, Shield, Scale, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useOTCSettings, useUpdateOTCSettings, OTCSettings, MarketSpeed, MARKET_SPEED_CONFIGS } from '@/hooks/useOTCSettings';
import { VolatilityLevel } from '@/hooks/useOTCPriceEngine';
import { Skeleton } from '@/components/ui/skeleton';
import { useOTCMarketConfigs } from '@/hooks/useOTCMarketConfig';
import OTCSymbolConfigCard from '@/components/admin/OTCSymbolConfigCard';
import { supabase } from '@/integrations/supabase/client';

const AdminOTCSettings: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  const { data: settings, isLoading } = useOTCSettings();
  const updateSettings = useUpdateOTCSettings();
  const { data: marketConfigs, isLoading: configsLoading } = useOTCMarketConfigs();
  const [otcSymbols, setOtcSymbols] = useState<string[]>([]);
  
  const [localSettings, setLocalSettings] = useState<OTCSettings | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch OTC symbols from markets table
  useEffect(() => {
    supabase.from('markets').select('symbol').eq('type', 'otc').eq('is_active', true).then(({ data }) => {
      if (data) setOtcSymbols(data.map(m => m.symbol).sort());
    });
  }, []);
  
  useEffect(() => {
    if (settings && !localSettings) {
      setLocalSettings(settings);
    }
  }, [settings, localSettings]);
  
  useEffect(() => {
    if (settings && localSettings) {
      const changed = 
        settings.is_enabled !== localSettings.is_enabled ||
        settings.volatility_level !== localSettings.volatility_level ||
        settings.max_candle_movement !== localSettings.max_candle_movement ||
        settings.default_payout !== localSettings.default_payout ||
        settings.market_speed !== localSettings.market_speed;
      setHasChanges(changed);
    }
  }, [settings, localSettings]);

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }
  
  const handleSave = async () => {
    if (!localSettings) return;
    await updateSettings.mutateAsync(localSettings);
    setHasChanges(false);
  };

  const volatilityDescriptions: Record<VolatilityLevel, { label: string; description: string; color: string }> = {
    low: { label: 'Low', description: '±0.05% per candle', color: 'text-success' },
    medium: { label: 'Medium', description: '±0.15% per candle', color: 'text-warning' },
    high: { label: 'High', description: '±0.30% per candle', color: 'text-destructive' },
  };

  const speedDescriptions: Record<MarketSpeed, { label: string; icon: React.ReactNode; color: string }> = {
    slow: { label: 'Slow', icon: <Turtle className="w-4 h-4" />, color: 'bg-success/20 text-success border-success/30' },
    normal: { label: 'Normal', icon: <Zap className="w-4 h-4" />, color: 'bg-primary/20 text-primary border-primary/30' },
    fast: { label: 'Fast', icon: <Rocket className="w-4 h-4" />, color: 'bg-destructive/20 text-destructive border-destructive/30' },
  };

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-admin-primary" />
              <h1 className="text-xl font-bold admin-gradient-text">OTC Market Settings</h1>
            </div>
          </div>
          {hasChanges && (
            <Button onClick={handleSave} disabled={updateSettings.isPending} className="admin-primary-btn">
              {updateSettings.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Changes
            </Button>
          )}
        </header>
        
        <main className="p-4 lg:p-6 space-y-6 max-w-4xl">
          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Power className="w-5 h-5" />
                OTC Market Status
              </CardTitle>
              <CardDescription>
                Enable or disable the OTC (Over-The-Counter) simulated market. OTC markets work 24/7 with simulated prices.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-12 w-full" />
              ) : (
                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${localSettings?.is_enabled ? 'bg-success animate-pulse' : 'bg-muted'}`} />
                    <div>
                      <p className="font-medium">OTC Market</p>
                      <p className="text-sm text-muted-foreground">
                        {localSettings?.is_enabled ? 'Active - Users can trade OTC pairs' : 'Disabled - OTC pairs hidden from users'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={localSettings?.is_enabled ?? false}
                    onCheckedChange={(checked) => 
                      setLocalSettings(prev => prev ? { ...prev, is_enabled: checked } : null)
                    }
                  />
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Volatility Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Price Volatility
              </CardTitle>
              <CardDescription>
                Control how much the simulated prices fluctuate. Higher volatility means larger price swings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <>
                  <div className="space-y-3">
                    <Label>Volatility Level</Label>
                    <Select
                      value={localSettings?.volatility_level ?? 'medium'}
                      onValueChange={(value: VolatilityLevel) => 
                        setLocalSettings(prev => prev ? { ...prev, volatility_level: value } : null)
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(volatilityDescriptions).map(([level, info]) => (
                          <SelectItem key={level} value={level}>
                            <div className="flex items-center gap-2">
                              <span className={info.color}>{info.label}</span>
                              <span className="text-muted-foreground text-xs">({info.description})</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {localSettings?.volatility_level && (
                      <div className="flex gap-2 mt-2">
                        <Badge variant={
                          localSettings.volatility_level === 'low' ? 'secondary' :
                          localSettings.volatility_level === 'medium' ? 'default' : 'destructive'
                        }>
                          {volatilityDescriptions[localSettings.volatility_level].label}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {volatilityDescriptions[localSettings.volatility_level].description}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Max Candle Movement (%)</Label>
                      <span className="font-mono text-sm text-muted-foreground">
                        ±{((localSettings?.max_candle_movement ?? 0.15) * 100).toFixed(2)}%
                      </span>
                    </div>
                    
                    {/* Presets */}
                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { label: 'Conservative', value: 0.08, Icon: Shield, desc: 'Smooth, low movement', color: 'bg-success/10 border-success/30 text-success' },
                        { label: 'Normal', value: 0.15, Icon: Scale, desc: 'Balanced trading', color: 'bg-primary/10 border-primary/30 text-primary' },
                        { label: 'Aggressive', value: 0.35, Icon: Flame, desc: 'High volatility swings', color: 'bg-destructive/10 border-destructive/30 text-destructive' },
                      ] as const).map((preset) => {
                        const isSelected = Math.abs((localSettings?.max_candle_movement ?? 0.15) - preset.value) < 0.005;
                        return (
                          <button
                            key={preset.label}
                            onClick={() => setLocalSettings(prev => prev ? { ...prev, max_candle_movement: preset.value } : null)}
                            className={`p-3 rounded-xl border-2 transition-all text-center ${
                              isSelected ? `${preset.color} border-current` : 'bg-secondary/30 border-border hover:border-primary/50'
                            }`}
                          >
                            <div className="flex justify-center mb-1"><preset.Icon className="w-5 h-5" /></div>
                            <div className={`font-bold text-sm ${isSelected ? '' : 'text-foreground'}`}>{preset.label}</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">±{(preset.value * 100).toFixed(0)}% · {preset.desc}</div>
                          </button>
                        );
                      })}
                    </div>

                    <Slider
                      value={[(localSettings?.max_candle_movement ?? 0.15) * 100]}
                      onValueChange={([value]) => 
                        setLocalSettings(prev => prev ? { ...prev, max_candle_movement: value / 100 } : null)
                      }
                      min={5}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Quick presets above, or fine-tune with the slider. Range: 0.05% - 1.00%
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          
          {/* Market Speed Control */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Market Speed
              </CardTitle>
              <CardDescription>
                Control how fast prices update and candles animate. Higher speed means more active market activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    {(Object.keys(speedDescriptions) as MarketSpeed[]).map((speed) => {
                      const info = speedDescriptions[speed];
                      const config = MARKET_SPEED_CONFIGS[speed];
                      const isSelected = localSettings?.market_speed === speed;
                      
                      return (
                        <button
                          key={speed}
                          onClick={() => setLocalSettings(prev => prev ? { ...prev, market_speed: speed } : null)}
                          className={`p-4 rounded-xl border-2 transition-all text-center ${
                            isSelected 
                              ? `${info.color} border-current` 
                              : 'bg-secondary/30 border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="text-2xl mb-1">{info.icon}</div>
                          <div className={`font-bold ${isSelected ? '' : 'text-foreground'}`}>
                            {info.label}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {config.tickInterval}ms tick
                          </div>
                          <div className="text-xs text-muted-foreground">
                            ±{config.volatility}% move
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  {localSettings?.market_speed && (
                    <div className="p-3 rounded-lg bg-secondary/50 text-sm">
                      <div className="flex items-center gap-2 text-foreground font-medium mb-1">
                        {speedDescriptions[localSettings.market_speed].icon}
                        <span>{speedDescriptions[localSettings.market_speed].label} Mode</span>
                      </div>
                      <p className="text-muted-foreground">
                        {MARKET_SPEED_CONFIGS[localSettings.market_speed].description}
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
          
          {/* Payout Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                Default Payout
              </CardTitle>
              <CardDescription>
                Set the default profit percentage for winning OTC trades. This applies to new OTC markets.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Payout Percentage</Label>
                    <span className="font-mono text-lg font-bold text-success">
                      {localSettings?.default_payout ?? 85}%
                    </span>
                  </div>
                  <Slider
                    value={[localSettings?.default_payout ?? 85]}
                    onValueChange={([value]) => 
                      setLocalSettings(prev => prev ? { ...prev, default_payout: value } : null)
                    }
                    min={50}
                    max={100}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Winning trades pay out the original amount plus this percentage as profit.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Per-Symbol OTC Config */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-5 h-5" />
                Per-Symbol Configuration
              </CardTitle>
              <CardDescription>
                Control each OTC symbol individually — mode, volatility, trend, bias, and spikes. Config applies to future candles only.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {configsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : otcSymbols.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active OTC markets found.</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {otcSymbols.map(sym => (
                    <OTCSymbolConfigCard
                      key={sym}
                      symbol={sym}
                      existingConfig={marketConfigs?.find(c => c.symbol === sym)}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Gauge className="w-5 h-5" />
                How OTC Markets Work
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                <strong>OTC (Over-The-Counter)</strong> markets use a simulated price engine with random walk algorithm to generate realistic price movements 24/7.
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Prices are generated using a random walk algorithm</li>
                <li>Each candle's open equals the previous candle's close</li>
                <li>High/Low wicks are generated for realistic appearance</li>
                <li>Markets are available 24/7, even when real markets are closed</li>
                <li>OTC symbols are prefixed with "OTC-" for easy identification</li>
              </ul>
            </CardContent>
          </Card>
          
          {/* Mobile Save Button */}
          {hasChanges && (
            <div className="lg:hidden fixed bottom-4 left-4 right-4">
              <Button onClick={handleSave} disabled={updateSettings.isPending} className="w-full">
                {updateSettings.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Changes
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminOTCSettings;
