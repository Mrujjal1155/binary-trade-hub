import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { X, RotateCcw, Layers } from 'lucide-react';

export interface IndicatorConfig {
  id: string;
  enabled: boolean;
  period: number;
  source: 'close' | 'open' | 'hl2' | 'ohlc4';
  lineWidth: number;
  opacity: number;
  overlay: boolean; // true = on main chart, false = sub-panel
}

export interface IndicatorPreset {
  name: string;
  indicators: IndicatorConfig[];
}

const DEFAULT_CONFIGS: Record<string, Partial<IndicatorConfig>> = {
  ma: { period: 20, source: 'close', lineWidth: 2, opacity: 100, overlay: true },
  ema: { period: 12, source: 'close', lineWidth: 2, opacity: 100, overlay: true },
  rsi: { period: 14, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  macd: { period: 12, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  bollinger: { period: 20, source: 'close', lineWidth: 1, opacity: 80, overlay: true },
  williams: { period: 14, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  momentum: { period: 10, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  stochastic: { period: 14, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  atr: { period: 14, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  cci: { period: 20, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  adx: { period: 14, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
  ichimoku: { period: 9, source: 'close', lineWidth: 1, opacity: 80, overlay: true },
  psar: { period: 14, source: 'close', lineWidth: 1, opacity: 100, overlay: true },
  obv: { period: 1, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
};

const PRESETS: IndicatorPreset[] = [
  {
    name: 'Default',
    indicators: [],
  },
  {
    name: 'Scalping',
    indicators: [
      { id: 'ema', enabled: true, period: 9, source: 'close', lineWidth: 2, opacity: 100, overlay: true },
      { id: 'rsi', enabled: true, period: 7, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
      { id: 'macd', enabled: true, period: 12, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
    ],
  },
  {
    name: 'Trend',
    indicators: [
      { id: 'ma', enabled: true, period: 50, source: 'close', lineWidth: 2, opacity: 100, overlay: true },
      { id: 'ema', enabled: true, period: 21, source: 'close', lineWidth: 2, opacity: 100, overlay: true },
      { id: 'bollinger', enabled: true, period: 20, source: 'close', lineWidth: 1, opacity: 80, overlay: true },
      { id: 'momentum', enabled: true, period: 14, source: 'close', lineWidth: 2, opacity: 100, overlay: false },
    ],
  },
];

const SOURCES = [
  { value: 'close' as const, label: 'Close' },
  { value: 'open' as const, label: 'Open' },
  { value: 'hl2' as const, label: 'HL/2' },
  { value: 'ohlc4' as const, label: 'OHLC/4' },
];

const STORAGE_KEY = 'indicator_configs';

function loadConfigs(): Record<string, IndicatorConfig> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function saveConfigs(configs: Record<string, IndicatorConfig>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
}

interface IndicatorSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIndicatorId: string | null;
  enabledIndicators: string[];
  onConfigChange: (configs: Record<string, IndicatorConfig>) => void;
  onToggleIndicator: (id: string) => void;
  onApplyPreset: (preset: IndicatorPreset) => void;
}

const IndicatorSettingsDialog: React.FC<IndicatorSettingsDialogProps> = ({
  open,
  onOpenChange,
  selectedIndicatorId,
  enabledIndicators,
  onConfigChange,
  onToggleIndicator,
  onApplyPreset,
}) => {
  const [configs, setConfigs] = useState<Record<string, IndicatorConfig>>(() => loadConfigs());
  const [activeTab, setActiveTab] = useState<'settings' | 'presets'>('settings');

  const indicatorId = selectedIndicatorId || enabledIndicators[0] || 'ma';

  const getConfig = (id: string): IndicatorConfig => {
    if (configs[id]) return configs[id];
    const defaults = DEFAULT_CONFIGS[id] || {};
    return {
      id,
      enabled: enabledIndicators.includes(id),
      period: defaults.period || 14,
      source: defaults.source || 'close',
      lineWidth: defaults.lineWidth || 2,
      opacity: defaults.opacity || 100,
      overlay: defaults.overlay ?? false,
    };
  };

  const config = getConfig(indicatorId);

  const updateConfig = (updates: Partial<IndicatorConfig>) => {
    const newConfig = { ...config, ...updates };
    const newConfigs = { ...configs, [indicatorId]: newConfig };
    setConfigs(newConfigs);
    saveConfigs(newConfigs);
    onConfigChange(newConfigs);
  };

  const handleReset = () => {
    const defaults = DEFAULT_CONFIGS[indicatorId] || {};
    const resetConfig: IndicatorConfig = {
      id: indicatorId,
      enabled: enabledIndicators.includes(indicatorId),
      period: defaults.period || 14,
      source: defaults.source || 'close',
      lineWidth: defaults.lineWidth || 2,
      opacity: defaults.opacity || 100,
      overlay: defaults.overlay ?? false,
    };
    const newConfigs = { ...configs, [indicatorId]: resetConfig };
    setConfigs(newConfigs);
    saveConfigs(newConfigs);
    onConfigChange(newConfigs);
  };

  const indicatorNames: Record<string, string> = {
    ma: 'Moving Average',
    ema: 'Exponential MA',
    rsi: 'RSI',
    macd: 'MACD',
    bollinger: 'Bollinger Bands',
    williams: 'Williams %R',
    momentum: 'Momentum',
    stochastic: 'Stochastic',
    atr: 'ATR',
    cci: 'CCI',
    adx: 'ADX',
    ichimoku: 'Ichimoku Cloud',
    psar: 'Parabolic SAR',
    obv: 'OBV',
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px] p-0 gap-0" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Indicator Settings</DialogTitle>
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold">{indicatorNames[indicatorId] || indicatorId.toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={handleReset} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground" title="Reset">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => onOpenChange(false)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'settings' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
            }`}
          >
            Settings
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'presets' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
            }`}
          >
            Presets
          </button>
        </div>

        <div className="p-4 space-y-4">
          {activeTab === 'settings' ? (
            <>
              {/* Period */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground">Period</span>
                  <span className="text-xs font-bold font-mono text-foreground">{config.period}</span>
                </div>
                <Slider
                  value={[config.period]}
                  onValueChange={([v]) => updateConfig({ period: v })}
                  min={2}
                  max={200}
                  step={1}
                />
              </div>

              {/* Source */}
              <div>
                <span className="text-xs font-medium text-muted-foreground block mb-2">Source</span>
                <div className="grid grid-cols-4 gap-1">
                  {SOURCES.map(s => (
                    <button
                      key={s.value}
                      onClick={() => updateConfig({ source: s.value })}
                      className={`py-1.5 rounded-lg text-[10px] font-semibold transition-all ${
                        config.source === s.value
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Width */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground">Line Width</span>
                  <span className="text-xs font-bold font-mono text-foreground">{config.lineWidth}px</span>
                </div>
                <Slider
                  value={[config.lineWidth]}
                  onValueChange={([v]) => updateConfig({ lineWidth: v })}
                  min={1}
                  max={5}
                  step={1}
                />
              </div>

              {/* Opacity */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground">Opacity</span>
                  <span className="text-xs font-bold font-mono text-foreground">{config.opacity}%</span>
                </div>
                <Slider
                  value={[config.opacity]}
                  onValueChange={([v]) => updateConfig({ opacity: v })}
                  min={20}
                  max={100}
                  step={5}
                />
              </div>

              {/* Overlay toggle */}
              {['ma', 'ema', 'bollinger', 'ichimoku', 'psar'].includes(indicatorId) && (
                <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-secondary/50">
                  <span className="text-xs font-medium">Show on main chart</span>
                  <button
                    onClick={() => updateConfig({ overlay: !config.overlay })}
                    className={`w-9 h-5 rounded-full transition-colors ${config.overlay ? 'bg-primary' : 'bg-muted'}`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-background shadow-sm transition-transform ${config.overlay ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              {PRESETS.map(preset => (
                <button
                  key={preset.name}
                  onClick={() => {
                    onApplyPreset(preset);
                    onOpenChange(false);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <p className="text-sm font-bold text-foreground">{preset.name}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {preset.indicators.length === 0
                      ? 'Clear all indicators'
                      : preset.indicators.map(i => i.id.toUpperCase()).join(' + ')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default IndicatorSettingsDialog;
export { PRESETS, DEFAULT_CONFIGS, loadConfigs, saveConfigs };
