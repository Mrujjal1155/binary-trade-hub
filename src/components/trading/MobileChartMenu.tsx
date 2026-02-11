import React, { useState } from 'react';
import { 
  MoreHorizontal, X, Pencil, BarChart3, History, Settings, RotateCcw, Check,
  CandlestickChart as CandlestickIcon, TrendingUp, AreaChart, ChevronRight, Trash2, BarChart
} from 'lucide-react';
import { TimeframeValue } from '@/hooks/useCandleEngine';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';

interface TimeframeItem {
  label: string;
  value: TimeframeValue;
}

interface IndicatorItem {
  id: string;
  name: string;
  description: string;
  color: string;
}

interface MobileChartMenuProps {
  timeframes: TimeframeItem[];
  selectedTimeframe: TimeframeValue;
  onTimeframeChange: (value: TimeframeValue) => void;
  availableIndicators: IndicatorItem[];
  enabledIndicators: string[];
  onIndicatorToggle: (id: string) => void;
  showDrawingTools: boolean;
  onDrawingToolsToggle: () => void;
  drawingsCount: number;
  openTradesCount: number;
  onTradesClick: () => void;
  onSettingsClick: () => void;
  onReset: () => void;
  chartType: 'candles' | 'line' | 'area';
  onChartTypeChange: (type: 'candles' | 'line' | 'area') => void;
}

// Drawing tools list (matching Quotex style)
const DRAWING_ITEMS = [
  'Arc', 'Cross Line', 'Curve', 'Cyclic Lines', 'Date Range',
  'Date and Price Range', 'Disjoint Channel', 'Extended Line',
  'Fibonacci Fan', 'Fibonacci Retracement', 'Flat Top/Bottom',
  'Gann Box', 'Horizontal line', 'Parallel Channel', 'Pitchfan',
  'Pitchfork', 'Price Range', 'Ray', 'Rectangle', 'Trend Line',
  'Triangle', 'Vertical Line',
];

// Indicator categories (matching Quotex style)
const INDICATOR_CATEGORIES = [
  {
    name: 'TREND INDICATORS',
    items: [
      { id: 'ma', name: 'Moving Average' },
      { id: 'ema', name: 'EMA' },
      { id: 'bollinger', name: 'Bollinger Bands' },
      { id: 'alligator', name: 'Alligator' },
      { id: 'envelopes', name: 'Envelopes' },
      { id: 'fractal', name: 'Fractal' },
      { id: 'ichimoku', name: 'Ichimoku Cloud' },
      { id: 'keltner', name: 'Keltner channel' },
      { id: 'donchian', name: 'Donchian channel' },
      { id: 'supertrend', name: 'Supertrend' },
      { id: 'parabolic', name: 'Parabolic SAR' },
      { id: 'zigzag', name: 'Zig Zag' },
    ]
  },
  {
    name: 'OSCILLATORS',
    items: [
      { id: 'rsi', name: 'RSI' },
      { id: 'macd', name: 'MACD' },
      { id: 'adx', name: 'ADX' },
      { id: 'aroon', name: 'Aroon' },
      { id: 'awesome', name: 'Awesome Oscillator' },
      { id: 'bears', name: 'Bears power' },
      { id: 'bulls', name: 'Bulls power' },
      { id: 'cci', name: 'CCI' },
      { id: 'stochastic', name: 'Stochastic' },
      { id: 'williams', name: 'Williams %R' },
      { id: 'momentum', name: 'Momentum' },
    ]
  }
];

const MobileChartMenu: React.FC<MobileChartMenuProps> = ({
  timeframes,
  selectedTimeframe,
  onTimeframeChange,
  availableIndicators,
  enabledIndicators,
  onIndicatorToggle,
  showDrawingTools,
  onDrawingToolsToggle,
  drawingsCount,
  openTradesCount,
  onTradesClick,
  onSettingsClick,
  onReset,
  chartType,
  onChartTypeChange,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<'timeframe' | null>(null);
  const [indicatorDrawerOpen, setIndicatorDrawerOpen] = useState(false);
  const [drawingDrawerOpen, setDrawingDrawerOpen] = useState(false);
  const [chartTypeDrawerOpen, setChartTypeDrawerOpen] = useState(false);

  const selectedTfLabel = timeframes.find(t => t.value === selectedTimeframe)?.label || '1m';

  const handleMenuItemClick = (action: string) => {
    switch (action) {
      case 'timeframe':
        setActiveSubmenu(activeSubmenu === 'timeframe' ? null : 'timeframe');
        break;
      case 'indicators':
        setActiveSubmenu(null);
        setMenuOpen(false);
        setTimeout(() => setIndicatorDrawerOpen(true), 100);
        break;
      case 'drawing':
        setActiveSubmenu(null);
        setMenuOpen(false);
        setTimeout(() => setDrawingDrawerOpen(true), 100);
        break;
      case 'chartType':
        setActiveSubmenu(null);
        setMenuOpen(false);
        setTimeout(() => setChartTypeDrawerOpen(true), 100);
        break;
      case 'trades':
        setActiveSubmenu(null);
        setMenuOpen(false);
        onTradesClick();
        break;
      case 'settings':
        setActiveSubmenu(null);
        setMenuOpen(false);
        onSettingsClick();
        break;
      case 'reset':
        setActiveSubmenu(null);
        setMenuOpen(false);
        onReset();
        break;
    }
  };

  // Check if an indicator is actually functional (exists in availableIndicators)
  const isIndicatorFunctional = (id: string) => availableIndicators.some(i => i.id === id);

  return (
    <>
      {/* Floating Menu Container - Top Left */}
      <div className="absolute top-2 left-2 z-30 flex flex-col items-start gap-1.5">
        {/* 3-Dot Toggle + Close */}
        <button
          onClick={() => {
            setMenuOpen(!menuOpen);
            if (menuOpen) setActiveSubmenu(null);
          }}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-lg ${
            menuOpen
              ? 'bg-primary text-primary-foreground'
              : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
          }`}
        >
          {menuOpen ? <X className="w-4 h-4" /> : <MoreHorizontal className="w-5 h-5" />}
        </button>

        {/* Expanded Vertical Menu */}
        {menuOpen && (
          <div className="flex flex-col gap-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Timeframe */}
            <button
              onClick={() => handleMenuItemClick('timeframe')}
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-[11px] font-bold transition-all shadow-lg ${
                activeSubmenu === 'timeframe'
                  ? 'bg-foreground text-background'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              {selectedTfLabel}
            </button>

            {/* Drawing Tools */}
            <button
              onClick={() => handleMenuItemClick('drawing')}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-lg relative ${
                showDrawingTools || drawingsCount > 0
                  ? 'bg-warning/20 text-warning border border-warning/40'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              <Pencil className="w-4 h-4" />
              {drawingsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-warning text-warning-foreground text-[8px] font-bold flex items-center justify-center">
                  {drawingsCount}
                </span>
              )}
            </button>

            {/* Indicators */}
            <button
              onClick={() => handleMenuItemClick('indicators')}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-lg relative ${
                enabledIndicators.length > 0
                  ? 'bg-primary/20 text-primary border border-primary/40'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              {enabledIndicators.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-primary text-primary-foreground text-[8px] font-bold flex items-center justify-center">
                  {enabledIndicators.length}
                </span>
              )}
            </button>

            {/* Chart Type */}
            <button
              onClick={() => handleMenuItemClick('chartType')}
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg"
            >
              {chartType === 'candles' ? <CandlestickIcon className="w-4 h-4" /> :
               chartType === 'line' ? <TrendingUp className="w-4 h-4" /> :
               <AreaChart className="w-4 h-4" />}
            </button>

            {/* Settings */}
            <button
              onClick={() => handleMenuItemClick('settings')}
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Reset */}
            <button
              onClick={() => handleMenuItemClick('reset')}
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Timeframe Popup */}
        {menuOpen && activeSubmenu === 'timeframe' && (
          <div className="absolute left-12 top-12 bg-card/95 backdrop-blur-md border border-border/60 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-left-2 duration-200 z-40">
            <div className="grid grid-cols-3 gap-2 min-w-[180px]">
              {timeframes.map((tf) => (
                <button
                  key={tf.value}
                  onClick={() => {
                    onTimeframeChange(tf.value);
                    setActiveSubmenu(null);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedTimeframe === tf.value
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Trades Button - Always visible below menu */}
      {!menuOpen && (
        <div className="absolute top-14 left-2 z-20">
          <button
            onClick={onTradesClick}
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg relative"
          >
            <History className="w-4 h-4" />
            {openTradesCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-success text-success-foreground text-[8px] font-bold flex items-center justify-center animate-pulse">
                {openTradesCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* ============ INDICATORS DRAWER (Full Screen, Quotex Style) ============ */}
      <Drawer open={indicatorDrawerOpen} onOpenChange={setIndicatorDrawerOpen}>
        <DrawerContent className="bg-background border-border !h-[92vh] !max-h-[92vh]">
          <DrawerHeader className="border-b border-border/50 flex items-center justify-between px-4 py-3">
            <DrawerTitle className="text-lg font-semibold">Indicators</DrawerTitle>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto">
            {INDICATOR_CATEGORIES.map(category => (
              <div key={category.name}>
                <div className="px-4 pt-5 pb-2">
                  <span className="text-xs font-semibold text-muted-foreground tracking-wider">{category.name}</span>
                </div>
                {category.items.map(item => {
                  const functional = isIndicatorFunctional(item.id);
                  const active = enabledIndicators.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => functional && onIndicatorToggle(item.id)}
                      className={`w-full flex items-center justify-between px-4 py-3.5 transition-colors ${
                        functional ? 'hover:bg-secondary/50 active:bg-secondary/70' : 'opacity-40'
                      }`}
                    >
                      <span className={`text-sm font-medium ${active ? 'text-primary' : 'text-foreground'}`}>
                        {item.name}
                      </span>
                      {active ? (
                        <Check className="w-4 h-4 text-primary" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
            
            {/* Delete All button */}
            {enabledIndicators.length > 0 && (
              <div className="p-4 mt-2">
                <button
                  onClick={() => enabledIndicators.forEach(id => onIndicatorToggle(id))}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Delete all</span>
                </button>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* ============ DRAWINGS DRAWER (Full Screen, Quotex Style) ============ */}
      <Drawer open={drawingDrawerOpen} onOpenChange={setDrawingDrawerOpen}>
        <DrawerContent className="bg-background border-border !h-[92vh] !max-h-[92vh]">
          <DrawerHeader className="border-b border-border/50 flex items-center justify-between px-4 py-3">
            <DrawerTitle className="text-lg font-semibold">Drawings</DrawerTitle>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto">
            <div className="px-4 pt-5 pb-2">
              <span className="text-xs font-semibold text-muted-foreground tracking-wider">DRAWINGS</span>
            </div>
            {DRAWING_ITEMS.map(item => (
              <button
                key={item}
                onClick={() => {
                  setDrawingDrawerOpen(false);
                  onDrawingToolsToggle();
                }}
                className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-secondary/50 active:bg-secondary/70 transition-colors"
              >
                <span className="text-sm font-medium text-foreground">{item}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            ))}

            {/* Delete All button */}
            {drawingsCount > 0 && (
              <div className="p-4 mt-2">
                <button
                  onClick={() => {
                    onReset();
                    setDrawingDrawerOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Delete all</span>
                </button>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* ============ CHART TYPE DRAWER (Quotex Style) ============ */}
      <Drawer open={chartTypeDrawerOpen} onOpenChange={setChartTypeDrawerOpen}>
        <DrawerContent className="bg-background border-border">
          <div className="p-4 space-y-1">
            {[
              { type: 'area' as const, icon: AreaChart, label: 'Area' },
              { type: 'candles' as const, icon: CandlestickIcon, label: 'Candles' },
              { type: 'line' as const, icon: TrendingUp, label: 'Line' },
              { type: 'candles' as const, icon: BarChart, label: 'Heiken Ashi' },
            ].map(({ type, icon: Icon, label }) => (
              <button
                key={type}
                onClick={() => {
                  onChartTypeChange(type);
                  setChartTypeDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-4 rounded-lg text-sm font-medium transition-all ${
                  chartType === type
                    ? 'text-foreground bg-secondary/50'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/30'
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default MobileChartMenu;
