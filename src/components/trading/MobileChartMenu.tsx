import React, { useState } from 'react';
import { 
  MoreHorizontal, X, Pencil, BarChart3, History, Settings, RotateCcw, Check,
  CandlestickChart as CandlestickIcon, TrendingUp, AreaChart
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
  // Timeframe
  timeframes: TimeframeItem[];
  selectedTimeframe: TimeframeValue;
  onTimeframeChange: (value: TimeframeValue) => void;
  // Indicators
  availableIndicators: IndicatorItem[];
  enabledIndicators: string[];
  onIndicatorToggle: (id: string) => void;
  // Drawing tools
  showDrawingTools: boolean;
  onDrawingToolsToggle: () => void;
  drawingsCount: number;
  // Trades
  openTradesCount: number;
  onTradesClick: () => void;
  // Settings
  onSettingsClick: () => void;
  // Reset
  onReset: () => void;
  // Chart type
  chartType: 'candles' | 'line' | 'area';
  onChartTypeChange: (type: 'candles' | 'line' | 'area') => void;
}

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
  const [activeSubmenu, setActiveSubmenu] = useState<'timeframe' | 'indicators' | 'chartType' | null>(null);

  const selectedTfLabel = timeframes.find(t => t.value === selectedTimeframe)?.label || '1m';

  const handleMenuItemClick = (action: string) => {
    switch (action) {
      case 'timeframe':
        setActiveSubmenu(activeSubmenu === 'timeframe' ? null : 'timeframe');
        break;
      case 'indicators':
        setActiveSubmenu(null);
        setMenuOpen(false);
        // Open indicators drawer
        setTimeout(() => setIndicatorDrawerOpen(true), 100);
        break;
      case 'drawing':
        setActiveSubmenu(null);
        setMenuOpen(false);
        onDrawingToolsToggle();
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
      case 'chartType':
        setActiveSubmenu(activeSubmenu === 'chartType' ? null : 'chartType');
        break;
      case 'reset':
        setActiveSubmenu(null);
        setMenuOpen(false);
        onReset();
        break;
    }
  };

  const [indicatorDrawerOpen, setIndicatorDrawerOpen] = useState(false);

  return (
    <>
      {/* Floating Menu Container - Top Left */}
      <div className="absolute top-2 left-2 z-30 flex flex-col items-start gap-1.5">
        {/* 3-Dot Toggle Button */}
        <button
          onClick={() => {
            setMenuOpen(!menuOpen);
            if (menuOpen) setActiveSubmenu(null);
          }}
          className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow-lg ${
            menuOpen
              ? 'bg-primary text-primary-foreground'
              : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
          }`}
        >
          {menuOpen ? <X className="w-5 h-5" /> : <MoreHorizontal className="w-5 h-5" />}
        </button>

        {/* Expanded Vertical Menu */}
        {menuOpen && (
          <div className="flex flex-col gap-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Timeframe Button */}
            <button
              onClick={() => handleMenuItemClick('timeframe')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center text-xs font-bold transition-all shadow-lg ${
                activeSubmenu === 'timeframe'
                  ? 'bg-foreground text-background'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              {selectedTfLabel}
            </button>

            {/* Drawing Tools Button */}
            <button
              onClick={() => handleMenuItemClick('drawing')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow-lg relative ${
                showDrawingTools || drawingsCount > 0
                  ? 'bg-warning/20 text-warning border border-warning/40'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              <Pencil className="w-5 h-5" />
              {drawingsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-warning text-warning-foreground text-[9px] font-bold flex items-center justify-center">
                  {drawingsCount}
                </span>
              )}
            </button>

            {/* Indicators Button */}
            <button
              onClick={() => handleMenuItemClick('indicators')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow-lg relative ${
                enabledIndicators.length > 0
                  ? 'bg-primary/20 text-primary border border-primary/40'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
              {enabledIndicators.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center">
                  {enabledIndicators.length}
                </span>
              )}
            </button>

            {/* Chart Type Button */}
            <button
              onClick={() => handleMenuItemClick('chartType')}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow-lg ${
                activeSubmenu === 'chartType'
                  ? 'bg-foreground text-background'
                  : 'bg-card/90 backdrop-blur-sm border border-border/60 text-foreground'
              }`}
            >
              {chartType === 'candles' ? <CandlestickIcon className="w-5 h-5" /> :
               chartType === 'line' ? <TrendingUp className="w-5 h-5" /> :
               <AreaChart className="w-5 h-5" />}
            </button>

            {/* Settings Button */}
            <button
              onClick={() => handleMenuItemClick('settings')}
              className="w-11 h-11 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* Reset Button */}
            <button
              onClick={() => handleMenuItemClick('reset')}
              className="w-11 h-11 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Timeframe Popup - appears to the right */}
        {menuOpen && activeSubmenu === 'timeframe' && (
          <div className="absolute left-14 top-14 bg-card/95 backdrop-blur-md border border-border/60 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-left-2 duration-200 z-40">
            <div className="grid grid-cols-3 gap-2 min-w-[200px]">
              {timeframes.map((tf) => (
                <button
                  key={tf.value}
                  onClick={() => {
                    onTimeframeChange(tf.value);
                    setActiveSubmenu(null);
                  }}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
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

        {/* Chart Type Popup - appears to the right */}
        {menuOpen && activeSubmenu === 'chartType' && (
          <div className="absolute left-14 top-[232px] bg-card/95 backdrop-blur-md border border-border/60 rounded-xl p-3 shadow-2xl animate-in fade-in slide-in-from-left-2 duration-200 z-40">
            <div className="flex flex-col gap-1 min-w-[140px]">
              {[
                { type: 'candles' as const, icon: CandlestickIcon, label: 'Candlestick' },
                { type: 'line' as const, icon: TrendingUp, label: 'Line' },
                { type: 'area' as const, icon: AreaChart, label: 'Area' },
              ].map(({ type, icon: Icon, label }) => (
                <button
                  key={type}
                  onClick={() => {
                    onChartTypeChange(type);
                    setActiveSubmenu(null);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    chartType === type
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Trades Button - Below 3-dot menu, always visible */}
      <div className="absolute top-2 left-2 z-20" style={{ marginTop: menuOpen ? 'auto' : '52px' }}>
        {!menuOpen && (
          <button
            onClick={onTradesClick}
            className="w-11 h-11 rounded-xl flex items-center justify-center bg-card/90 backdrop-blur-sm border border-border/60 text-foreground transition-all shadow-lg relative"
            style={{ marginTop: '52px', position: 'absolute', top: 0, left: 0 }}
          >
            <History className="w-5 h-5" />
            {openTradesCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-success text-success-foreground text-[9px] font-bold flex items-center justify-center animate-pulse">
                {openTradesCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Indicators Drawer */}
      <Drawer open={indicatorDrawerOpen} onOpenChange={setIndicatorDrawerOpen}>
        <DrawerContent className="bg-card border-border">
          <DrawerHeader className="border-b border-border/50">
            <DrawerTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Technical Indicators
            </DrawerTitle>
          </DrawerHeader>
          <div className="p-4 max-h-[60vh] overflow-y-auto space-y-1">
            {availableIndicators.map(ind => (
              <button
                key={ind.id}
                onClick={() => onIndicatorToggle(ind.id)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-secondary/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-5 h-5 rounded border-2 flex items-center justify-center transition-colors"
                    style={{
                      borderColor: ind.color,
                      backgroundColor: enabledIndicators.includes(ind.id) ? ind.color : 'transparent'
                    }}
                  >
                    {enabledIndicators.includes(ind.id) && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-medium">{ind.name}</div>
                    <div className="text-xs text-muted-foreground">{ind.description}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default MobileChartMenu;
