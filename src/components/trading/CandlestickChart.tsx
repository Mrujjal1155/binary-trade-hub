import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ChartToolbar, { TimeframeOption, IndicatorOption } from './ChartToolbar';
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

const timeframeOptions: TimeframeOption[] = [
  { label: '5s', value: 5 },
  { label: '15s', value: 15 },
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
];

const defaultIndicators: IndicatorOption[] = [
  { id: 'ma', label: 'Moving Average', shortLabel: 'MA', enabled: false },
  { id: 'ema', label: 'Exponential MA', shortLabel: 'EMA', enabled: false },
  { id: 'rsi', label: 'RSI', shortLabel: 'RSI', enabled: false },
  { id: 'macd', label: 'MACD', shortLabel: 'MACD', enabled: false },
  { id: 'bollinger', label: 'Bollinger Bands', shortLabel: 'BB', enabled: false },
];

const MAX_CANDLES = 200; // Store more candles for history
const VISIBLE_CANDLES_BASE = 30; // Base number of visible candles

const CandlestickChart: React.FC<CandlestickChartProps> = ({ currentPrice }) => {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeOption>(timeframeOptions[3]);
  const [indicators, setIndicators] = useState<IndicatorOption[]>(defaultIndicators);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Zoom & Pan state
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState(0); // Number of candles to offset from right
  
  // Touch & Drag state
  const chartRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, offset: 0 });
  const [lastPinchDistance, setLastPinchDistance] = useState<number | null>(null);

  const enabledIndicators = indicators.filter(i => i.enabled).map(i => i.id);

  // Calculate visible candles based on zoom
  const visibleCandleCount = Math.max(10, Math.round(VISIBLE_CANDLES_BASE / zoomLevel));

  const initializeCandles = useCallback(() => {
    const initialCandles: Candle[] = [];
    let price = currentPrice;
    const candleDuration = selectedTimeframe.value * 1000;
    
    // Generate more historical candles
    for (let i = MAX_CANDLES; i >= 0; i--) {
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
    setPanOffset(0);
  }, [currentPrice, selectedTimeframe.value]);

  useEffect(() => {
    if (currentPrice > 0) {
      initializeCandles();
    }
  }, [selectedTimeframe.value]);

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
        setCandles(prev => [...prev.slice(-(MAX_CANDLES - 1)), currentCandle]);
        setCurrentCandle({
          time: Date.now(),
          open: currentPrice,
          high: currentPrice,
          low: currentPrice,
          close: currentPrice,
        });
      }
    }, selectedTimeframe.value * 1000);

    return () => clearInterval(interval);
  }, [currentCandle, currentPrice, selectedTimeframe.value]);

  const allCandles = useMemo(() => 
    currentCandle ? [...candles, currentCandle] : candles,
    [candles, currentCandle]
  );

  // Get visible candles based on pan offset and zoom
  const visibleCandles = useMemo(() => {
    const endIndex = allCandles.length - panOffset;
    const startIndex = Math.max(0, endIndex - visibleCandleCount);
    return allCandles.slice(startIndex, endIndex);
  }, [allCandles, panOffset, visibleCandleCount]);

  // Calculate indicators
  const indicatorData = useChartIndicators(visibleCandles, enabledIndicators);

  const handleIndicatorToggle = (indicatorId: string) => {
    setIndicators(prev => 
      prev.map(i => i.id === indicatorId ? { ...i, enabled: !i.enabled } : i)
    );
  };

  const handleReset = () => {
    setIndicators(defaultIndicators);
    setZoomLevel(1);
    setPanOffset(0);
    initializeCandles();
  };

  // Zoom handlers
  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  };

  // Pan handlers
  const handlePanLeft = () => {
    const maxOffset = allCandles.length - visibleCandleCount;
    setPanOffset(prev => Math.min(prev + Math.floor(visibleCandleCount / 2), maxOffset));
  };

  const handlePanRight = () => {
    setPanOffset(prev => Math.max(prev - Math.floor(visibleCandleCount / 2), 0));
  };

  const canPanLeft = panOffset < allCandles.length - visibleCandleCount;
  const canPanRight = panOffset > 0;

  // Mouse/Touch drag handlers
  const handleDragStart = (clientX: number) => {
    setIsDragging(true);
    setDragStart({ x: clientX, offset: panOffset });
  };

  const handleDragMove = (clientX: number) => {
    if (!isDragging || !chartRef.current) return;
    
    const chartWidth = chartRef.current.offsetWidth;
    const candleWidth = chartWidth / visibleCandleCount;
    const deltaX = dragStart.x - clientX;
    const deltaCandleCount = Math.round(deltaX / candleWidth);
    
    const newOffset = Math.max(0, Math.min(
      dragStart.offset + deltaCandleCount,
      allCandles.length - visibleCandleCount
    ));
    
    setPanOffset(newOffset);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  // Pinch zoom handlers
  const handlePinchMove = (touches: React.TouchList) => {
    if (touches.length !== 2) return;
    
    const distance = Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY
    );
    
    if (lastPinchDistance !== null) {
      const delta = distance - lastPinchDistance;
      if (Math.abs(delta) > 10) {
        if (delta > 0) {
          handleZoomIn();
        } else {
          handleZoomOut();
        }
        setLastPinchDistance(distance);
      }
    } else {
      setLastPinchDistance(distance);
    }
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };
  
  if (visibleCandles.length === 0) return null;

  const prices = visibleCandles.flatMap(c => [c.high, c.low]);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const padding = priceRange * 0.1;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const chartRange = chartMax - chartMin;

  const chartWidth = 800;
  const chartHeight = 350;
  const candleWidth = chartWidth / (visibleCandles.length + 2);
  const candleGap = Math.max(1, 2 / zoomLevel);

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
    <div className={`w-full h-full bg-card rounded-lg flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}>
      {/* Chart Toolbar */}
      <ChartToolbar
        timeframes={timeframeOptions}
        selectedTimeframe={selectedTimeframe}
        onTimeframeChange={setSelectedTimeframe}
        indicators={indicators}
        onIndicatorToggle={handleIndicatorToggle}
        isFullscreen={isFullscreen}
        onFullscreenToggle={() => setIsFullscreen(!isFullscreen)}
        onReset={handleReset}
        zoomLevel={zoomLevel}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        canPanLeft={canPanLeft}
        canPanRight={canPanRight}
        onPanLeft={handlePanLeft}
        onPanRight={handlePanRight}
      />

      {/* Chart Area */}
      <div 
        ref={chartRef}
        className="flex-1 p-2 sm:p-4 relative select-none touch-none cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => handleDragStart(e.clientX)}
        onMouseMove={(e) => handleDragMove(e.clientX)}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
        onTouchStart={(e) => {
          if (e.touches.length === 1) {
            handleDragStart(e.touches[0].clientX);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2) {
            handlePinchMove(e.touches);
          } else if (e.touches.length === 1 && isDragging) {
            handleDragMove(e.touches[0].clientX);
          }
        }}
        onTouchEnd={() => {
          handleDragEnd();
          setLastPinchDistance(null);
        }}
        onWheel={handleWheel}
      >
        {/* Price Labels */}
        <div className="absolute right-1 sm:right-2 top-2 sm:top-4 bottom-2 sm:bottom-4 w-14 sm:w-16 flex flex-col justify-between text-[10px] sm:text-xs text-muted-foreground font-mono">
          {[...priceLevels].reverse().map((price, i) => (
            <span key={i}>{price >= 1000 ? price.toFixed(2) : price.toFixed(4)}</span>
          ))}
        </div>

        {/* Pan indicator */}
        {panOffset > 0 && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded bg-primary/20 text-primary text-[10px] font-medium">
            Historical View ({panOffset} candles back)
          </div>
        )}

        {/* Zoom indicator */}
        <div className="absolute bottom-2 left-2 px-2 py-1 rounded bg-secondary/50 text-muted-foreground text-[10px] font-medium">
          {visibleCandles.length} candles • {Math.round(zoomLevel * 100)}%
        </div>

        {/* Chart */}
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

            {/* Bollinger Bands */}
            {indicatorData.bollinger && (
              <g>
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                  strokeOpacity="0.4"
                  points={visibleCandles.map((_, i) => {
                    const val = indicatorData.bollinger!.upper[i];
                    if (isNaN(val)) return '';
                    return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                  strokeOpacity="0.6"
                  points={visibleCandles.map((_, i) => {
                    const val = indicatorData.bollinger!.middle[i];
                    if (isNaN(val)) return '';
                    return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                  strokeOpacity="0.4"
                  points={visibleCandles.map((_, i) => {
                    const val = indicatorData.bollinger!.lower[i];
                    if (isNaN(val)) return '';
                    return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
              </g>
            )}

            {/* Moving Average Line */}
            {indicatorData.ma && (
              <polyline
                fill="none"
                stroke="hsl(var(--warning))"
                strokeWidth="1.5"
                points={visibleCandles.map((_, i) => {
                  const val = indicatorData.ma![i];
                  if (isNaN(val)) return '';
                  return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                }).filter(Boolean).join(' ')}
              />
            )}

            {/* EMA Line */}
            {indicatorData.ema && (
              <polyline
                fill="none"
                stroke="hsl(var(--success))"
                strokeWidth="1.5"
                points={visibleCandles.map((_, i) => {
                  const val = indicatorData.ema![i];
                  if (isNaN(val)) return '';
                  return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                }).filter(Boolean).join(' ')}
              />
            )}

            {/* Candles */}
            {visibleCandles.map((candle, i) => {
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
                    strokeWidth={zoomLevel > 1.5 ? 2 : 1}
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
              fontFamily="JetBrains Mono, monospace"
            >
              {currentPrice >= 1000 ? currentPrice.toFixed(2) : currentPrice.toFixed(4)}
            </text>
          </svg>
        </div>

        {/* RSI Indicator Panel */}
        {indicatorData.rsi && (
          <div className="absolute bottom-0 left-0 right-14 sm:right-20 h-10 sm:h-12 bg-secondary/50 border-t border-border/50 rounded-b-lg">
            <div className="flex items-center h-full px-2 sm:px-4">
              <span className="text-[10px] text-muted-foreground mr-2">RSI(14)</span>
              <div className="flex-1 relative h-5 sm:h-6">
                <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                  <line x1="0" y1="30" x2="100" y2="30" stroke="hsl(var(--destructive))" strokeWidth="0.5" strokeOpacity="0.5" strokeDasharray="2 2" />
                  <line x1="0" y1="70" x2="100" y2="70" stroke="hsl(var(--success))" strokeWidth="0.5" strokeOpacity="0.5" strokeDasharray="2 2" />
                  <polyline
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="1.5"
                    points={indicatorData.rsi.map((val, i) => {
                      if (isNaN(val)) return '';
                      const x = (i / (indicatorData.rsi!.length - 1)) * 100;
                      const y = 100 - val;
                      return `${x},${y}`;
                    }).filter(Boolean).join(' ')}
                  />
                </svg>
              </div>
              <span className="text-xs font-mono font-bold text-primary ml-2">
                {indicatorData.rsi[indicatorData.rsi.length - 1]?.toFixed(1) || '--'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandlestickChart;
