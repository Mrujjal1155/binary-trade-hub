import React from 'react';
import { 
  Activity, 
  Maximize2, 
  Minimize2,
  RotateCcw,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  History
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';

export interface TimeframeOption {
  label: string;
  value: number; // in seconds
}

export interface IndicatorOption {
  id: string;
  label: string;
  shortLabel: string;
  enabled: boolean;
}

interface ChartToolbarProps {
  timeframes: TimeframeOption[];
  selectedTimeframe: TimeframeOption;
  onTimeframeChange: (timeframe: TimeframeOption) => void;
  indicators: IndicatorOption[];
  onIndicatorToggle: (indicatorId: string) => void;
  isFullscreen: boolean;
  onFullscreenToggle: () => void;
  onReset: () => void;
  // Zoom & Pan controls (optional)
  zoomLevel?: number;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  canPanLeft?: boolean;
  canPanRight?: boolean;
  onPanLeft?: () => void;
  onPanRight?: () => void;
  // Trades button
  openTradesCount?: number;
  onTradesClick?: () => void;
}

const ChartToolbar: React.FC<ChartToolbarProps> = ({
  timeframes,
  selectedTimeframe,
  onTimeframeChange,
  indicators,
  onIndicatorToggle,
  isFullscreen,
  onFullscreenToggle,
  onReset,
  zoomLevel,
  onZoomIn,
  onZoomOut,
  canPanLeft,
  canPanRight,
  onPanLeft,
  onPanRight,
  openTradesCount = 0,
  onTradesClick,
}) => {
  const activeIndicators = indicators.filter(i => i.enabled);

  return (
    <div className="flex items-center gap-1 sm:gap-2 p-2 bg-card/50 backdrop-blur-sm border-b border-border/50 overflow-x-auto">
      {/* Timeframe Selector */}
      <div className="flex items-center gap-0.5 sm:gap-1 p-1 rounded-lg bg-secondary/50 flex-shrink-0">
        {timeframes.map((tf) => (
          <button
            key={tf.value}
            onClick={() => onTimeframeChange(tf)}
            className={`px-1.5 sm:px-2 py-1 rounded text-[10px] sm:text-xs font-medium transition-all ${
              selectedTimeframe.value === tf.value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            {tf.label}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-border/50 flex-shrink-0 hidden sm:block" />

      {/* Indicators Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className="gap-1 text-xs h-7 sm:h-8 px-2 flex-shrink-0"
          >
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Indicators</span>
            {activeIndicators.length > 0 && (
              <span className="px-1 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold">
                {activeIndicators.length}
              </span>
            )}
            <ChevronDown className="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
            Technical Indicators
          </div>
          <DropdownMenuSeparator />
          {indicators.map((indicator) => (
            <DropdownMenuCheckboxItem
              key={indicator.id}
              checked={indicator.enabled}
              onCheckedChange={() => onIndicatorToggle(indicator.id)}
            >
              <span className="flex-1">{indicator.label}</span>
              <span className="text-[10px] text-muted-foreground ml-2">
                {indicator.shortLabel}
              </span>
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Active Indicators Pills */}
      {activeIndicators.length > 0 && (
        <div className="hidden lg:flex items-center gap-1 flex-shrink-0">
          {activeIndicators.map((indicator) => (
            <span
              key={indicator.id}
              className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium"
            >
              {indicator.shortLabel}
            </span>
          ))}
        </div>
      )}

      {/* Spacer */}
      <div className="flex-1 min-w-2" />

      {/* Pan Controls - Only show if pan handlers provided */}
      {onPanLeft && onPanRight && (
        <>
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={onPanLeft}
              disabled={!canPanLeft}
              title="Previous Data"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={onPanRight}
              disabled={!canPanRight}
              title="Next Data"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="h-4 w-px bg-border/50 flex-shrink-0" />
        </>
      )}

      {/* Zoom Controls - Unlimited zoom, no limits */}
      {onZoomIn && onZoomOut && (
        <>
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={onZoomOut}
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 sm:h-8 sm:w-8"
              onClick={onZoomIn}
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>
          <div className="h-4 w-px bg-border/50 flex-shrink-0" />
        </>
      )}

      {/* Trades Button - Right Side */}
      {onTradesClick && (
        <>
          <div className="h-4 w-px bg-border/50 flex-shrink-0" />
          <Button 
            variant="ghost" 
            size="sm" 
            className="gap-1 text-xs h-7 sm:h-8 px-2 flex-shrink-0 relative"
            onClick={onTradesClick}
          >
            <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden sm:inline">Trades</span>
            {openTradesCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-success text-success-foreground text-[10px] font-bold flex items-center justify-center animate-pulse">
                {openTradesCount}
              </span>
            )}
          </Button>
        </>
      )}

      <div className="h-4 w-px bg-border/50 flex-shrink-0" />

      {/* Chart Controls */}
      <div className="flex items-center gap-0.5 flex-shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 sm:h-8 sm:w-8"
          onClick={onReset}
          title="Reset Chart"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 sm:h-8 sm:w-8"
          onClick={onFullscreenToggle}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </Button>
      </div>
    </div>
  );
};

export default ChartToolbar;
