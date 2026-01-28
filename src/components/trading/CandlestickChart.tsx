import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';
import { useChartIndicators } from '@/hooks/useChartIndicators';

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
  const [selectedTimeframe, setSelectedTimeframe] = useState(60); // seconds
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Simple zoom: controls how many candles to show (fewer = zoomed in)
  const [visibleCandleCount, setVisibleCandleCount] = useState(30);
  
  const timeframes = [
    { label: '5s', value: 5 },
    { label: '15s', value: 15 },
    { label: '30s', value: 30 },
    { label: '1m', value: 60 },
    { label: '5m', value: 300 },
    { label: '15m', value: 900 },
  ];

  // Initialize candles
  const initializeCandles = useCallback(() => {
    if (currentPrice <= 0) return;
    
    const initialCandles: Candle[] = [];
    let price = currentPrice;
    const candleDuration = selectedTimeframe * 1000;
    
    for (let i = 60; i >= 0; i--) {
      const open = price;
      const change = (Math.random() - 0.48) * (currentPrice * 0.002);
      const close = open + change;
      const high = Math.max(open, close) + Math.random() * (currentPrice * 0.001);
      const low = Math.min(open, close) - Math.random() * (currentPrice * 0.001);
      
      initialCandles.push({
        time: Date.now() - i * candleDuration,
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
  }, [currentPrice, selectedTimeframe]);

  useEffect(() => {
    if (currentPrice > 0) {
      initializeCandles();
    }
  }, [selectedTimeframe]);

  // Update current candle with live price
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

  // Add new candle based on timeframe
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentCandle) {
        setCandles(prev => [...prev.slice(-59), currentCandle]);
        setCurrentCandle({
          time: Date.now(),
          open: currentPrice,
          high: currentPrice,
          low: currentPrice,
          close: currentPrice,
        });
      }
    }, selectedTimeframe * 1000);

    return () => clearInterval(interval);
  }, [currentCandle, currentPrice, selectedTimeframe]);

  // All candles including current
  const allCandles = useMemo(() => 
    currentCandle ? [...candles, currentCandle] : candles,
    [candles, currentCandle]
  );

  // Get visible candles based on zoom level
  const displayCandles = useMemo(() => {
    return allCandles.slice(-visibleCandleCount);
  }, [allCandles, visibleCandleCount]);

  // Zoom handlers
  const handleZoomIn = () => {
    setVisibleCandleCount(prev => Math.max(10, prev - 5));
  };

  const handleZoomOut = () => {
    setVisibleCandleCount(prev => Math.min(60, prev + 5));
  };

  const handleReset = () => {
    setVisibleCandleCount(30);
    initializeCandles();
  };

  if (displayCandles.length === 0) return null;

  // Calculate chart dimensions
  const prices = displayCandles.flatMap(c => [c.high, c.low]);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const padding = priceRange * 0.1;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const chartRange = chartMax - chartMin;

  const chartWidth = 800;
  const chartHeight = 350;
  const candleWidth = chartWidth / (displayCandles.length + 2);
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

  const zoomPercentage = Math.round((30 / visibleCandleCount) * 100);

  return (
    <div className={`w-full h-full bg-card rounded-lg flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 bg-card/80 border-b border-border/50 flex-wrap gap-2">
        {/* Timeframe Selector */}
        <div className="flex items-center gap-0.5 p-1 rounded-lg bg-secondary/50">
          {timeframes.map((tf) => (
            <button
              key={tf.value}
              onClick={() => setSelectedTimeframe(tf.value)}
              className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                selectedTimeframe === tf.value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleZoomOut}
            disabled={visibleCandleCount >= 60}
            className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="Zoom Out (দূরে দেখুন)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          
          <div className="px-3 py-1 rounded-lg bg-primary/20 text-primary text-xs font-bold min-w-[60px] text-center">
            {zoomPercentage}%
          </div>
          
          <button
            onClick={handleZoomIn}
            disabled={visibleCandleCount <= 10}
            className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="Zoom In (কাছে দেখুন)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-border/50 mx-1" />

          <button
            onClick={handleReset}
            className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Chart Area */}
      <div className="flex-1 p-2 sm:p-4 relative">
        {/* Price Labels */}
        <div className="absolute right-1 sm:right-2 top-2 bottom-2 w-14 sm:w-16 flex flex-col justify-between text-[10px] sm:text-xs text-muted-foreground font-mono z-10">
          {[...priceLevels].reverse().map((price, i) => (
            <span key={i} className="text-right">{price >= 1000 ? price.toFixed(2) : price.toFixed(4)}</span>
          ))}
        </div>

        {/* Zoom info */}
        <div className="absolute top-2 left-2 px-2 py-1 rounded bg-secondary/70 text-muted-foreground text-[10px] font-medium z-10">
          {displayCandles.length} ক্যান্ডেল দেখাচ্ছে
        </div>

        {/* Chart SVG */}
        <div className="w-full h-full pr-14 sm:pr-20">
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
            {displayCandles.map((candle, i) => {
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
                    width={Math.max(candleWidth - candleGap * 2, 2)}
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
              fontFamily="monospace"
              fontWeight="bold"
            >
              {currentPrice >= 1000 ? currentPrice.toFixed(2) : currentPrice.toFixed(4)}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};

export default CandlestickChart;
