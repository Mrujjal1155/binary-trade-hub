import React from 'react';
import { 
  Activity, 
  Clock, 
  Maximize2, 
  Minimize2,
  RotateCcw,
  ChevronDown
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
}) => {
  const activeIndicators = indicators.filter(i => i.enabled);

  return (
    <div className="flex items-center gap-2 p-2 bg-card/50 backdrop-blur-sm border-b border-border/50">
      {/* Timeframe Selector */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary/50">
        {timeframes.map((tf) => (
          <button
            key={tf.value}
            onClick={() => onTimeframeChange(tf)}
            className={`px-2 py-1 rounded text-xs font-medium transition-all ${
              selectedTimeframe.value === tf.value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            {tf.label}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-border/50" />

      {/* Indicators Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className="gap-1.5 text-xs h-8"
          >
            <Activity className="w-4 h-4" />
            <span className="hidden sm:inline">Indicators</span>
            {activeIndicators.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold">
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
        <div className="hidden md:flex items-center gap-1">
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
      <div className="flex-1" />

      {/* Chart Controls */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onReset}
          title="Reset Chart"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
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
