import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTrading } from '@/contexts/TradingContext';

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface ProfessionalChartProps {
  showPendingTrades: boolean;
}

const ProfessionalChart: React.FC<ProfessionalChartProps> = ({ showPendingTrades }) => {
  const { selectedMarket, getOpenTrades, selectedExpiry } = useTrading();
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('00:00');
  
  const currentPrice = selectedMarket?.current_price || 0;
  const openTrades = getOpenTrades();

  // Initialize candles
  useEffect(() => {
    if (!currentPrice) return;
    
    const initialCandles: Candle[] = [];
    let price = currentPrice;
    
    for (let i = 40; i >= 0; i--) {
      const open = price;
      const change = (Math.random() - 0.48) * (currentPrice * 0.002);
      const close = open + change;
      const high = Math.max(open, close) + Math.random() * (currentPrice * 0.001);
      const low = Math.min(open, close) - Math.random() * (currentPrice * 0.001);
      
      initialCandles.push({
        time: Date.now() - i * 60000,
        open,
        high,
        low,
        close,
      });
      
      price = close;
    }
    
    setCandles(initialCandles);
    setCurrentCandle({
      time: Date.now(),
      open: price,
      high: price,
      low: price,
      close: price,
    });
  }, [selectedMarket?.id]);

  // Update current candle with live price
  useEffect(() => {
    if (!currentCandle || !currentPrice) return;

    setCurrentCandle(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        close: currentPrice,
        high: Math.max(prev.high, currentPrice),
        low: Math.min(prev.low, currentPrice),
      };
    });
  }, [currentPrice]);

  // Add new candle periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentCandle) {
        setCandles(prev => [...prev.slice(-39), currentCandle]);
        setCurrentCandle({
          time: Date.now(),
          open: currentPrice,
          high: currentPrice,
          low: currentPrice,
          close: currentPrice,
        });
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [currentCandle, currentPrice]);

  // Timer countdown for current candle
  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      const candleEnd = currentCandle ? currentCandle.time + 60000 : now;
      const remaining = Math.max(0, Math.floor((candleEnd - now) / 1000));
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      setTimeRemaining(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [currentCandle]);

  const allCandles = useMemo(() => 
    currentCandle ? [...candles, currentCandle] : candles,
    [candles, currentCandle]
  );

  if (allCandles.length === 0 || !selectedMarket) {
    return (
      <div className="w-full h-full bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Calculate chart dimensions
  const prices = allCandles.flatMap(c => [c.high, c.low]);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const padding = priceRange * 0.15;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const chartRange = chartMax - chartMin;

  const chartWidth = 1000;
  const chartHeight = 500;
  const candleWidth = chartWidth / (allCandles.length + 3);
  const candleGap = 2;

  const priceToY = (price: number) => {
    return chartHeight - ((price - chartMin) / chartRange) * chartHeight;
  };

  // Price levels for grid
  const priceLevels = [];
  const levelCount = 6;
  for (let i = 0; i <= levelCount; i++) {
    const price = chartMin + (chartRange * i) / levelCount;
    priceLevels.push(price);
  }

  // Format price for display
  const formatPrice = (price: number) => {
    return price >= 1000 ? price.toFixed(2) : price.toFixed(5);
  };

  return (
    <div className="w-full h-full bg-background relative overflow-hidden">
      {/* Price Labels on Right */}
      <div className="absolute right-0 top-0 bottom-0 w-16 flex flex-col justify-between text-[10px] text-muted-foreground font-mono py-2 z-10 bg-gradient-to-l from-background via-background to-transparent">
        {priceLevels.reverse().map((price, i) => (
          <span key={i} className="text-right pr-2">{formatPrice(price)}</span>
        ))}
      </div>

      {/* Chart SVG */}
      <div className="w-full h-full pr-16">
        <svg 
          viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          {/* Grid Lines */}
          {priceLevels.map((price, i) => (
            <line
              key={i}
              x1="0"
              y1={priceToY(price)}
              x2={chartWidth}
              y2={priceToY(price)}
              stroke="hsl(var(--border))"
              strokeWidth="0.5"
              strokeOpacity="0.3"
            />
          ))}

          {/* Vertical Grid Lines (Time) */}
          {Array.from({ length: 8 }).map((_, i) => (
            <line
              key={`v-${i}`}
              x1={(i + 1) * (chartWidth / 8)}
              y1="0"
              x2={(i + 1) * (chartWidth / 8)}
              y2={chartHeight}
              stroke="hsl(var(--border))"
              strokeWidth="0.5"
              strokeOpacity="0.2"
            />
          ))}

          {/* Candles */}
          {allCandles.map((candle, i) => {
            const x = (i + 1) * candleWidth;
            const isUp = candle.close >= candle.open;
            const color = isUp ? 'hsl(var(--success))' : 'hsl(var(--destructive))';
            
            const bodyTop = Math.min(priceToY(candle.open), priceToY(candle.close));
            const bodyBottom = Math.max(priceToY(candle.open), priceToY(candle.close));
            const bodyHeight = Math.max(bodyBottom - bodyTop, 2);

            return (
              <g key={i}>
                {/* Wick */}
                <line
                  x1={x + candleWidth / 2 - candleGap}
                  y1={priceToY(candle.high)}
                  x2={x + candleWidth / 2 - candleGap}
                  y2={priceToY(candle.low)}
                  stroke={color}
                  strokeWidth="1"
                />
                {/* Body */}
                <rect
                  x={x}
                  y={bodyTop}
                  width={candleWidth - candleGap * 2}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {/* Entry Price Lines for Open Trades */}
          {showPendingTrades && openTrades.map((trade, i) => (
            <g key={trade.id}>
              <line
                x1="0"
                y1={priceToY(trade.entry_price)}
                x2={chartWidth}
                y2={priceToY(trade.entry_price)}
                stroke={trade.direction === 'call' ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
                strokeWidth="1"
                strokeDasharray="6 4"
                strokeOpacity="0.6"
              />
            </g>
          ))}

          {/* Current Price Line */}
          <line
            x1="0"
            y1={priceToY(currentPrice)}
            x2={chartWidth}
            y2={priceToY(currentPrice)}
            stroke="hsl(var(--primary))"
            strokeWidth="1.5"
            strokeDasharray="4 2"
          />

          {/* Expiry Vertical Line */}
          <line
            x1={chartWidth - 60}
            y1="0"
            x2={chartWidth - 60}
            y2={chartHeight}
            stroke="hsl(var(--warning))"
            strokeWidth="1"
            strokeDasharray="6 4"
            strokeOpacity="0.5"
          />
        </svg>
      </div>

      {/* Floating Current Price Bubble */}
      <div 
        className="absolute right-16 transform -translate-y-1/2 z-20"
        style={{ top: `${(priceToY(currentPrice) / chartHeight) * 100}%` }}
      >
        <div className="px-2 py-1 rounded bg-primary text-primary-foreground text-xs font-mono font-bold shadow-lg">
          {formatPrice(currentPrice)}
        </div>
      </div>

      {/* Time Label */}
      <div className="absolute left-4 top-4 z-20">
        <div className="px-3 py-1.5 rounded-lg bg-card/80 backdrop-blur-sm border border-border/50 text-foreground text-xs font-medium">
          {selectedExpiry.label}
        </div>
      </div>

      {/* Countdown Timer Bubble */}
      <div className="absolute right-20 top-4 z-20">
        <div className="px-3 py-1.5 rounded-lg bg-warning/20 border border-warning/30 text-warning text-sm font-mono font-bold animate-pulse">
          {timeRemaining}
        </div>
      </div>
    </div>
  );
};

export default ProfessionalChart;
