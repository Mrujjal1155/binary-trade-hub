import React, { useState, useEffect } from 'react';

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface CandlestickChartProps {
  currentPrice: number;
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({ currentPrice }) => {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);

  useEffect(() => {
    // Initialize with some historical data
    const initialCandles: Candle[] = [];
    let price = currentPrice;
    
    for (let i = 30; i >= 0; i--) {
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
  }, []);

  useEffect(() => {
    if (!currentCandle) return;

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

  // Add new candle every minute
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentCandle) {
        setCandles(prev => [...prev.slice(-29), currentCandle]);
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

  const allCandles = currentCandle ? [...candles, currentCandle] : candles;
  
  if (allCandles.length === 0) return null;

  const prices = allCandles.flatMap(c => [c.high, c.low]);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const padding = priceRange * 0.1;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const chartRange = chartMax - chartMin;

  const chartWidth = 800;
  const chartHeight = 400;
  const candleWidth = chartWidth / (allCandles.length + 2);
  const candleGap = 2;

  const priceToY = (price: number) => {
    return chartHeight - ((price - chartMin) / chartRange) * chartHeight;
  };

  // Price levels for grid
  const priceLevels = [];
  const levelCount = 5;
  for (let i = 0; i <= levelCount; i++) {
    const price = chartMin + (chartRange * i) / levelCount;
    priceLevels.push(price);
  }

  return (
    <div className="w-full h-full bg-card rounded-lg p-4 relative">
      {/* Price Labels */}
      <div className="absolute right-2 top-4 bottom-4 w-16 flex flex-col justify-between text-xs text-muted-foreground font-mono">
        {priceLevels.reverse().map((price, i) => (
          <span key={i}>{price >= 1000 ? price.toFixed(2) : price.toFixed(4)}</span>
        ))}
      </div>

      {/* Chart */}
      <div className="w-full h-full pr-20">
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
              strokeDasharray="4 4"
            />
          ))}

          {/* Candles */}
          {allCandles.map((candle, i) => {
            const x = (i + 1) * candleWidth;
            const isUp = candle.close >= candle.open;
            const color = isUp ? 'hsl(var(--success))' : 'hsl(var(--destructive))';
            
            const bodyTop = Math.min(priceToY(candle.open), priceToY(candle.close));
            const bodyBottom = Math.max(priceToY(candle.open), priceToY(candle.close));
            const bodyHeight = Math.max(bodyBottom - bodyTop, 1);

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

          {/* Current Price Line */}
          <line
            x1="0"
            y1={priceToY(currentPrice)}
            x2={chartWidth}
            y2={priceToY(currentPrice)}
            stroke="hsl(var(--primary))"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          
          {/* Current Price Label */}
          <rect
            x={chartWidth - 80}
            y={priceToY(currentPrice) - 10}
            width="80"
            height="20"
            fill="hsl(var(--primary))"
            rx="4"
          />
          <text
            x={chartWidth - 40}
            y={priceToY(currentPrice) + 4}
            textAnchor="middle"
            fontSize="11"
            fill="hsl(var(--primary-foreground))"
            fontFamily="JetBrains Mono, monospace"
          >
            {currentPrice >= 1000 ? currentPrice.toFixed(2) : currentPrice.toFixed(4)}
          </text>
        </svg>
      </div>
    </div>
  );
};

export default CandlestickChart;
