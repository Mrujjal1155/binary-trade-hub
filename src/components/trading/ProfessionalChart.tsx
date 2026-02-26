import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useTrading } from '@/contexts/TradingContext';
import ChartToolbar, { TimeframeOption, IndicatorOption } from './ChartToolbar';
import { useChartIndicators } from '@/hooks/useChartIndicators';
import TradeHistoryPopup from './TradeHistoryPopup';

interface Candle {
  time: number;
  open: number;
  high: number;
  close: number;
  low: number;
}

interface ProfessionalChartProps {
  showPendingTrades: boolean;
}

interface TouchState {
  lastPinchDistance: number | null;
  lastTouchX: number | null;
  lastTouchY: number | null;
  isTouching: boolean;
}

const timeframeOptions: TimeframeOption[] = [
  { label: '10s', value: 10 },
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
  { label: '1h', value: 3600 },
];

const defaultIndicators: IndicatorOption[] = [
  { id: 'ma', label: 'Moving Average', shortLabel: 'MA', enabled: false },
  { id: 'ema', label: 'Exponential MA', shortLabel: 'EMA', enabled: false },
  { id: 'rsi', label: 'RSI', shortLabel: 'RSI', enabled: false },
  { id: 'macd', label: 'MACD', shortLabel: 'MACD', enabled: false },
  { id: 'bollinger', label: 'Bollinger Bands', shortLabel: 'BB', enabled: false },
];

const ProfessionalChart: React.FC<ProfessionalChartProps> = ({ showPendingTrades }) => {
  const { selectedMarket, getOpenTrades, selectedExpiry } = useTrading();
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('00:00');
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeOption>(timeframeOptions[3]);
  const [indicators, setIndicators] = useState<IndicatorOption[]>(defaultIndicators);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tradesPopupOpen, setTradesPopupOpen] = useState(false);
  
  // Zoom & Pan state
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffsetX, setPanOffsetX] = useState(0);
  const [panOffsetY, setPanOffsetY] = useState(0);
  
  // Touch gesture refs
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const touchStateRef = useRef<TouchState>({
    lastPinchDistance: null,
    lastTouchX: null,
    lastTouchY: null,
    isTouching: false,
  });
  
  // Double-tap detection refs
  const lastTapTimeRef = useRef<number>(0);
  const doubleTapDelay = 300; // ms
  
  const currentPrice = selectedMarket?.current_price || 0;
  const openTrades = getOpenTrades();
  const enabledIndicators = indicators.filter(i => i.enabled).map(i => i.id);
  
  // Zoom handlers (for toolbar buttons)
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  
  // Pan handlers (for toolbar buttons)
  const handlePanLeft = () => setPanOffsetX(prev => prev - 50);
  const handlePanRight = () => setPanOffsetX(prev => prev + 50);
  
  const canPanLeft = true;
  const canPanRight = true;

  // Reset zoom and pan to default
  const resetZoomAndPan = useCallback(() => {
    setZoomLevel(1);
    setPanOffsetX(0);
    setPanOffsetY(0);
  }, []);

  // Touch gesture handlers
  const getDistance = (touch1: Touch, touch2: Touch) => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch start
      const distance = getDistance(e.touches[0], e.touches[1]);
      touchStateRef.current.lastPinchDistance = distance;
    } else if (e.touches.length === 1) {
      // Check for double-tap
      const currentTime = Date.now();
      const timeSinceLastTap = currentTime - lastTapTimeRef.current;
      
      if (timeSinceLastTap < doubleTapDelay && timeSinceLastTap > 0) {
        // Double-tap detected - reset zoom and pan
        resetZoomAndPan();
        lastTapTimeRef.current = 0; // Reset to prevent triple-tap
      } else {
        lastTapTimeRef.current = currentTime;
      }
      
      // Pan start
      touchStateRef.current.lastTouchX = e.touches[0].clientX;
      touchStateRef.current.lastTouchY = e.touches[0].clientY;
      touchStateRef.current.isTouching = true;
    }
  }, [resetZoomAndPan]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch zoom
      e.preventDefault();
      const currentDistance = getDistance(e.touches[0], e.touches[1]);
      
      if (touchStateRef.current.lastPinchDistance !== null) {
        const delta = currentDistance - touchStateRef.current.lastPinchDistance;
        const zoomDelta = delta * 0.005; // Sensitivity
        
        setZoomLevel(prev => {
          const newZoom = prev + zoomDelta;
          return Math.max(0.5, Math.min(3, newZoom));
        });
      }
      
      touchStateRef.current.lastPinchDistance = currentDistance;
    } else if (e.touches.length === 1 && touchStateRef.current.isTouching) {
      // Pan
      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      
      if (touchStateRef.current.lastTouchX !== null && touchStateRef.current.lastTouchY !== null) {
        const deltaX = currentX - touchStateRef.current.lastTouchX;
        const deltaY = currentY - touchStateRef.current.lastTouchY;
        
        setPanOffsetX(prev => prev + deltaX);
        setPanOffsetY(prev => {
          const newY = prev + deltaY;
          // Limit vertical pan
          return Math.max(-100, Math.min(100, newY));
        });
      }
      
      touchStateRef.current.lastTouchX = currentX;
      touchStateRef.current.lastTouchY = currentY;
    }
  }, []);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    touchStateRef.current.lastPinchDistance = null;
    touchStateRef.current.lastTouchX = null;
    touchStateRef.current.lastTouchY = null;
    touchStateRef.current.isTouching = false;
  }, []);

  // Mouse wheel zoom for desktop
  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * -0.001;
    setZoomLevel(prev => {
      const newZoom = prev + zoomDelta;
      return Math.max(0.5, Math.min(3, newZoom));
    });
  }, []);

  // Double-click handler for desktop
  const handleDoubleClick = useCallback((e: MouseEvent) => {
    e.preventDefault();
    resetZoomAndPan();
  }, [resetZoomAndPan]);

  // Attach touch, wheel, and double-click listeners
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('dblclick', handleDoubleClick);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('dblclick', handleDoubleClick);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, handleWheel, handleDoubleClick]);

  // Initialize candles based on timeframe
  const initializeCandles = useCallback(() => {
    if (!currentPrice) return;
    
    const initialCandles: Candle[] = [];
    let price = currentPrice;
    const candleDuration = selectedTimeframe.value * 1000;
    
    for (let i = 40; i >= 0; i--) {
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
    
    // Reset zoom and pan on new data
    setZoomLevel(1);
    setPanOffsetX(0);
    setPanOffsetY(0);
  }, [selectedMarket?.id, selectedTimeframe.value, currentPrice]);

  // Initialize candles
  useEffect(() => {
    initializeCandles();
  }, [selectedMarket?.id, selectedTimeframe.value]);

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

  // Add new candle periodically based on timeframe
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
    }, selectedTimeframe.value * 1000);

    return () => clearInterval(interval);
  }, [currentCandle, currentPrice, selectedTimeframe.value]);

  // Timer countdown for current candle
  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      const candleEnd = currentCandle ? currentCandle.time + (selectedTimeframe.value * 1000) : now;
      const remaining = Math.max(0, Math.floor((candleEnd - now) / 1000));
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      setTimeRemaining(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [currentCandle, selectedTimeframe.value]);

  const allCandles = useMemo(() => 
    currentCandle ? [...candles, currentCandle] : candles,
    [candles, currentCandle]
  );

  // Calculate indicators
  const indicatorData = useChartIndicators(allCandles, enabledIndicators);

  const handleIndicatorToggle = (indicatorId: string) => {
    setIndicators(prev => 
      prev.map(i => i.id === indicatorId ? { ...i, enabled: !i.enabled } : i)
    );
  };

  const handleReset = () => {
    setIndicators(defaultIndicators);
    setZoomLevel(1);
    setPanOffsetX(0);
    setPanOffsetY(0);
    initializeCandles();
  };

  const handleFullscreenToggle = () => {
    setIsFullscreen(!isFullscreen);
  };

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
    if (price < 0.001) return price.toFixed(8);
    if (price < 0.01) return price.toFixed(6);
    if (price < 1) return price.toFixed(5);
    if (price < 100) return price.toFixed(4);
    return price.toFixed(2);
  };

  // Calculate viewBox based on zoom and pan
  const viewBoxWidth = chartWidth / zoomLevel;
  const viewBoxHeight = chartHeight / zoomLevel;
  const viewBoxX = Math.max(0, (chartWidth - viewBoxWidth) / 2 - panOffsetX / zoomLevel);
  const viewBoxY = Math.max(0, (chartHeight - viewBoxHeight) / 2 - panOffsetY / zoomLevel);

  return (
    <div className={`w-full h-full bg-background flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}>
      {/* Chart Toolbar */}
      <ChartToolbar
        timeframes={timeframeOptions}
        selectedTimeframe={selectedTimeframe}
        onTimeframeChange={setSelectedTimeframe}
        indicators={indicators}
        onIndicatorToggle={handleIndicatorToggle}
        isFullscreen={isFullscreen}
        onFullscreenToggle={handleFullscreenToggle}
        onReset={handleReset}
        zoomLevel={zoomLevel}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        canPanLeft={canPanLeft}
        canPanRight={canPanRight}
        onPanLeft={handlePanLeft}
        onPanRight={handlePanRight}
        openTradesCount={openTrades.length}
        onTradesClick={() => setTradesPopupOpen(true)}
      />
      
      {/* Trades History Popup (controlled by toolbar) */}
      <TradeHistoryPopup 
        externalOpen={tradesPopupOpen} 
        onExternalOpenChange={setTradesPopupOpen}
        hideButton={true}
      />

      {/* Chart Area with Touch Gestures */}
      <div 
        ref={chartContainerRef}
        className="flex-1 relative overflow-hidden touch-none select-none"
        style={{ cursor: 'grab' }}
      >
        {/* Zoom Level Indicator */}
        {zoomLevel !== 1 && (
          <div className="absolute top-2 left-2 z-20 px-2 py-1 rounded bg-secondary/80 text-xs font-mono text-muted-foreground">
            {(zoomLevel * 100).toFixed(0)}%
          </div>
        )}

        {/* Price Labels on Right */}
        <div className="absolute right-0 top-0 bottom-0 w-16 flex flex-col justify-between text-[10px] text-muted-foreground font-mono py-2 z-10 bg-gradient-to-l from-background via-background to-transparent pointer-events-none">
          {[...priceLevels].reverse().map((price, i) => (
            <span key={i} className="text-right pr-2">{formatPrice(price)}</span>
          ))}
        </div>

        {/* Chart SVG */}
        <div className="w-full h-full pr-16">
          <svg 
            viewBox={`${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}`} 
            className="w-full h-full"
            preserveAspectRatio="xMidYMid slice"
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

            {/* Bollinger Bands */}
            {indicatorData.bollinger && (
              <g>
                {/* Upper band */}
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                  strokeOpacity="0.4"
                  points={allCandles.map((_, i) => {
                    const val = indicatorData.bollinger!.upper[i];
                    if (isNaN(val)) return '';
                    return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
                {/* Middle band */}
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                  strokeOpacity="0.6"
                  points={allCandles.map((_, i) => {
                    const val = indicatorData.bollinger!.middle[i];
                    if (isNaN(val)) return '';
                    return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
                {/* Lower band */}
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                  strokeOpacity="0.4"
                  points={allCandles.map((_, i) => {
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
                points={allCandles.map((_, i) => {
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
                points={allCandles.map((_, i) => {
                  const val = indicatorData.ema![i];
                  if (isNaN(val)) return '';
                  return `${(i + 1) * candleWidth + candleWidth / 2},${priceToY(val)}`;
                }).filter(Boolean).join(' ')}
              />
            )}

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
          className="absolute right-16 transform -translate-y-1/2 z-20 pointer-events-none"
          style={{ top: `${(priceToY(currentPrice) / chartHeight) * 100}%` }}
        >
          <div className="px-2 py-1 rounded bg-primary text-primary-foreground text-xs font-mono font-bold shadow-lg">
            {formatPrice(currentPrice)}
          </div>
        </div>


        {/* Countdown Timer Bubble */}
        <div className="absolute right-20 top-4 z-20 pointer-events-none">
          <div className="px-3 py-1.5 rounded-lg bg-warning/20 border border-warning/30 text-warning text-sm font-mono font-bold animate-pulse">
            {timeRemaining}
          </div>
        </div>

        {/* RSI Indicator Panel */}
        {indicatorData.rsi && (
          <div className="absolute bottom-0 left-0 right-16 h-16 bg-card/90 border-t border-border/50 pointer-events-none">
            <div className="flex items-center h-full px-4">
              <span className="text-[10px] text-muted-foreground mr-2">RSI(14)</span>
              <div className="flex-1 relative h-8">
                <svg className="w-full h-full" preserveAspectRatio="none">
                  {/* Overbought/Oversold Lines */}
                  <line x1="0" y1="20%" x2="100%" y2="20%" stroke="hsl(var(--destructive))" strokeWidth="0.5" strokeOpacity="0.5" strokeDasharray="2 2" />
                  <line x1="0" y1="80%" x2="100%" y2="80%" stroke="hsl(var(--success))" strokeWidth="0.5" strokeOpacity="0.5" strokeDasharray="2 2" />
                  {/* RSI Line */}
                  <polyline
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="1.5"
                    points={indicatorData.rsi.map((val, i) => {
                      if (isNaN(val)) return '';
                      const x = (i / (indicatorData.rsi!.length - 1)) * 100;
                      const y = 100 - val;
                      return `${x}%,${y}%`;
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

        {/* MACD Indicator Panel */}
        {indicatorData.macd && !indicatorData.rsi && (
          <div className="absolute bottom-0 left-0 right-16 h-16 bg-card/90 border-t border-border/50 pointer-events-none">
            <div className="flex items-center h-full px-4">
              <span className="text-[10px] text-muted-foreground mr-2">MACD</span>
              <div className="flex-1 relative h-10">
                <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                  {/* Zero Line */}
                  <line x1="0" y1="50" x2="100" y2="50" stroke="hsl(var(--border))" strokeWidth="0.5" />
                  {/* MACD Line */}
                  <polyline
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="1"
                    points={indicatorData.macd.macd.map((val, i) => {
                      if (isNaN(val)) return '';
                      const x = (i / (indicatorData.macd!.macd.length - 1)) * 100;
                      const y = 50 - val * 5000;
                      return `${x},${Math.max(0, Math.min(100, y))}`;
                    }).filter(Boolean).join(' ')}
                  />
                  {/* Signal Line */}
                  <polyline
                    fill="none"
                    stroke="hsl(var(--warning))"
                    strokeWidth="1"
                    points={indicatorData.macd.signal.map((val, i) => {
                      if (isNaN(val)) return '';
                      const x = (i / (indicatorData.macd!.signal.length - 1)) * 100;
                      const y = 50 - val * 5000;
                      return `${x},${Math.max(0, Math.min(100, y))}`;
                    }).filter(Boolean).join(' ')}
                  />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfessionalChart;
