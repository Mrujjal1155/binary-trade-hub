import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { 
  OTCMarketConfig, OTCMarketMode, DEFAULT_CONFIG, MODE_LABELS, 
  useUpsertOTCMarketConfig, useDeleteOTCMarketConfig 
} from '@/hooks/useOTCMarketConfig';

interface OTCSymbolConfigCardProps {
  symbol: string;
  existingConfig?: OTCMarketConfig;
}

const OTCSymbolConfigCard: React.FC<OTCSymbolConfigCardProps> = ({ symbol, existingConfig }) => {
  const upsert = useUpsertOTCMarketConfig();
  const deleteConfig = useDeleteOTCMarketConfig();
  
  const [config, setConfig] = useState<OTCMarketConfig>({
    symbol,
    ...DEFAULT_CONFIG,
    ...existingConfig,
  });
  
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (existingConfig) {
      setConfig({ symbol, ...DEFAULT_CONFIG, ...existingConfig });
    }
  }, [existingConfig, symbol]);

  useEffect(() => {
    if (!existingConfig) {
      setHasChanges(false);
      return;
    }
    const changed = 
      config.mode !== existingConfig.mode ||
      config.base_volatility_percent !== existingConfig.base_volatility_percent ||
      config.trend_strength_percent !== existingConfig.trend_strength_percent ||
      config.bias_percent !== existingConfig.bias_percent ||
      config.spike_probability_percent !== existingConfig.spike_probability_percent ||
      config.spike_strength_percent !== existingConfig.spike_strength_percent;
    setHasChanges(changed);
  }, [config, existingConfig]);

  const handleSave = () => upsert.mutateAsync(config);
  const handleReset = () => setConfig({ symbol, ...DEFAULT_CONFIG });
  const handleDelete = () => deleteConfig.mutateAsync(symbol);

  const modeInfo = MODE_LABELS[config.mode];

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold">{symbol}</span>
            <Badge variant="outline" className="text-xs">
              <modeInfo.Icon className="w-3 h-3" /> {modeInfo.label}
            </Badge>
          </div>
          <div className="flex gap-1">
            {existingConfig && (
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleDelete} disabled={deleteConfig.isPending}>
                <Trash2 className="w-3.5 h-3.5 text-destructive" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleReset}>
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" className="h-7 text-xs" onClick={handleSave} disabled={upsert.isPending}>
              {upsert.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
              Apply
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Mode */}
        <div className="space-y-1.5">
          <Label className="text-xs">Mode</Label>
          <Select value={config.mode} onValueChange={(v: OTCMarketMode) => setConfig(prev => ({ ...prev, mode: v }))}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(Object.keys(MODE_LABELS) as OTCMarketMode[]).map(mode => (
                <SelectItem key={mode} value={mode}>
                  <span className="flex items-center gap-1.5">
                    {React.createElement(MODE_LABELS[mode].Icon, { className: 'w-3.5 h-3.5' })}
                    <span>{MODE_LABELS[mode].label}</span>
                    <span className="text-muted-foreground text-[10px]">— {MODE_LABELS[mode].description}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {/* Sliders Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Base Volatility */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <Label className="text-[10px]">Base Volatility</Label>
              <span className="font-mono text-[10px] text-muted-foreground">{config.base_volatility_percent.toFixed(2)}%</span>
            </div>
            <Slider value={[config.base_volatility_percent * 100]} onValueChange={([v]) => setConfig(prev => ({ ...prev, base_volatility_percent: v / 100 }))} min={1} max={100} step={1} />
          </div>

          {/* Trend Strength */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <Label className="text-[10px]">Trend Strength</Label>
              <span className="font-mono text-[10px] text-muted-foreground">{config.trend_strength_percent.toFixed(2)}%</span>
            </div>
            <Slider value={[config.trend_strength_percent * 100]} onValueChange={([v]) => setConfig(prev => ({ ...prev, trend_strength_percent: v / 100 }))} min={0} max={50} step={1} />
          </div>

          {/* Bias */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <Label className="text-[10px]">Bias Probability</Label>
              <span className="font-mono text-[10px] text-muted-foreground">{config.bias_percent.toFixed(0)}%</span>
            </div>
            <Slider value={[config.bias_percent]} onValueChange={([v]) => setConfig(prev => ({ ...prev, bias_percent: v }))} min={0} max={100} step={1} />
          </div>

          {/* Spike Chance */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <Label className="text-[10px]">Spike Chance</Label>
              <span className="font-mono text-[10px] text-muted-foreground">{config.spike_probability_percent.toFixed(0)}%</span>
            </div>
            <Slider value={[config.spike_probability_percent]} onValueChange={([v]) => setConfig(prev => ({ ...prev, spike_probability_percent: v }))} min={0} max={50} step={1} />
          </div>

          {/* Spike Strength (full width) */}
          <div className="col-span-2 space-y-1">
            <div className="flex justify-between">
              <Label className="text-[10px]">Spike Strength</Label>
              <span className="font-mono text-[10px] text-muted-foreground">{config.spike_strength_percent.toFixed(2)}%</span>
            </div>
            <Slider value={[config.spike_strength_percent * 100]} onValueChange={([v]) => setConfig(prev => ({ ...prev, spike_strength_percent: v / 100 }))} min={0} max={200} step={1} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OTCSymbolConfigCard;
