import React from 'react';
import { Candle } from '@/hooks/useCandleEngine';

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
  
  const formatPrice = (price: number) => {
    return price >= 1000 ? price.toFixed(2) : price.toFixed(5);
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

  const candleTime = candle.time;

  return (
    <div 
      className="absolute z-50 pointer-events-none"
      style={{ 
        left: Math.min(x + 15, window.innerWidth - 180),
        top: Math.max(y - 100, 10),
      }}
    >
      <div className="bg-card/95 backdrop-blur-md border border-border rounded-lg shadow-xl p-3 min-w-[160px]">
        {/* Time */}
        <div className="text-xs text-muted-foreground mb-2 pb-2 border-b border-border">
          {formatTime(candleTime)}
        </div>
        
        {/* OHLC Values */}
        <div className="space-y-1.5 text-xs font-mono">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">O</span>
            <span className="text-foreground font-medium">{formatPrice(candle.open)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">H</span>
            <span className="text-success font-medium">{formatPrice(candle.high)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">L</span>
            <span className="text-destructive font-medium">{formatPrice(candle.low)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">C</span>
            <span className={`font-medium ${isUp ? 'text-success' : 'text-destructive'}`}>
              {formatPrice(candle.close)}
            </span>
          </div>
        </div>

        {/* Change */}
        <div className={`mt-2 pt-2 border-t border-border text-xs font-medium ${
          isUp ? 'text-success' : 'text-destructive'
        }`}>
          {isUp ? '▲' : '▼'} {changePercent}%
        </div>
      </div>
    </div>
  );
};

export default ChartOHLCTooltip;
