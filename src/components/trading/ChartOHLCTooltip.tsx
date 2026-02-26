import React from 'react';
import { Candle } from '@/hooks/useServerCandles';

interface ChartOHLCTooltipProps {
  candle: Candle | null;
  x: number;
  y: number;
  visible: boolean;
}

const ChartOHLCTooltip: React.FC<ChartOHLCTooltipProps> = ({ candle, x, y, visible }) => {
  if (!visible || !candle) return null;

  const isUp = candle.close >= candle.open;
  const changePercent = ((candle.close - candle.open) / candle.open * 100).toFixed(2);
  const range = candle.high - candle.low;
  
  const formatPrice = (price: number) => {
    if (price < 0.001) return price.toFixed(8);
    if (price < 0.01) return price.toFixed(6);
    if (price < 1) return price.toFixed(5);
    if (price < 100) return price.toFixed(4);
    return price.toFixed(2);
  };

  const formatTime = (time: number) => {
    const date = new Date(time);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: false 
    });
  };

  const formatDate = (time: number) => {
    const date = new Date(time);
    return date.toLocaleDateString('en-US', { 
      month: 'short',
      day: 'numeric'
    });
  };

  const candleTime = candle.time;

  return (
    <div 
      className="absolute z-50 pointer-events-none"
      style={{ 
        left: Math.min(x + 15, window.innerWidth - 200),
        top: Math.max(y - 140, 10),
      }}
    >
      <div className="bg-background/95 backdrop-blur-md border border-border rounded-lg shadow-2xl overflow-hidden min-w-[170px]">
        {/* Header with time */}
        <div className="px-3 py-2 bg-secondary/50 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-foreground">{formatDate(candleTime)}</span>
            <span className="text-xs font-mono text-muted-foreground">{formatTime(candleTime)}</span>
          </div>
        </div>
        
        {/* OHLC Values */}
        <div className="p-3 space-y-2">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-sans">Open</span>
              <span className="text-foreground font-medium">{formatPrice(candle.open)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-sans">High</span>
              <span className="text-success font-medium">{formatPrice(candle.high)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-sans">Low</span>
              <span className="text-destructive font-medium">{formatPrice(candle.low)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-sans">Close</span>
              <span className={`font-medium ${isUp ? 'text-success' : 'text-destructive'}`}>
                {formatPrice(candle.close)}
              </span>
            </div>
          </div>

          {/* Range & Change */}
          <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
            <div className="text-muted-foreground">
              Range: <span className="text-foreground font-mono">{formatPrice(range)}</span>
            </div>
            <div className={`font-medium px-1.5 py-0.5 rounded ${
              isUp ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
            }`}>
              {isUp ? '▲' : '▼'} {changePercent}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChartOHLCTooltip;