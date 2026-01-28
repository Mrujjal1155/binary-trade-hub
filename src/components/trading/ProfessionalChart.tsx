import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTrading } from '@/contexts/TradingContext';
import ChartToolbar, { TimeframeOption, IndicatorOption } from './ChartToolbar';
import { useChartIndicators } from '@/hooks/useChartIndicators';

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

const ProfessionalChart: React.FC<ProfessionalChartProps> = ({ showPendingTrades }) => {
  const { selectedMarket, getOpenTrades, selectedExpiry } = useTrading();
  const [candles, setCandles] = useState<Candle[]>([]);
  const [currentCandle, setCurrentCandle] = useState<Candle | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>('00:00');
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeOption>(timeframeOptions[3]);
  const [indicators, setIndicators] = useState<IndicatorOption[]>(defaultIndicators);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Zoom & Pan state
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState(0);
  
  const currentPrice = selectedMarket?.current_price || 0;
  const openTrades = getOpenTrades();
  const enabledIndicators = indicators.filter(i => i.enabled).map(i => i.id);
  
  // Zoom handlers
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  
  // Pan handlers
  const handlePanLeft = () => setPanOffset(prev => Math.min(prev + 10, candles.length - 20));
  const handlePanRight = () => setPanOffset(prev => Math.max(prev - 10, 0));
  
  const canPanLeft = panOffset < candles.length - 20;
  const canPanRight = panOffset > 0;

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
    return price >= 1000 ? price.toFixed(2) : price.toFixed(5);
  };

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
      />

      {/* Chart Area */}
      <div className="flex-1 relative overflow-hidden">
        {/* Price Labels on Right */}
        <div className="absolute right-0 top-0 bottom-0 w-16 flex flex-col justify-between text-[10px] text-muted-foreground font-mono py-2 z-10 bg-gradient-to-l from-background via-background to-transparent">
          {[...priceLevels].reverse().map((price, i) => (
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
          className="absolute right-16 transform -translate-y-1/2 z-20"
          style={{ top: `${(priceToY(currentPrice) / chartHeight) * 100}%` }}
        >
          <div className="px-2 py-1 rounded bg-primary text-primary-foreground text-xs font-mono font-bold shadow-lg">
            {formatPrice(currentPrice)}
          </div>
        </div>


        {/* Countdown Timer Bubble */}
        <div className="absolute right-20 top-4 z-20">
          <div className="px-3 py-1.5 rounded-lg bg-warning/20 border border-warning/30 text-warning text-sm font-mono font-bold animate-pulse">
            {timeRemaining}
          </div>
        </div>

        {/* RSI Indicator Panel */}
        {indicatorData.rsi && (
          <div className="absolute bottom-0 left-0 right-16 h-16 bg-card/90 border-t border-border/50">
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
          <div className="absolute bottom-0 left-0 right-16 h-16 bg-card/90 border-t border-border/50">
            <div className="flex items-center h-full px-4">
              <span className="text-[10px] text-muted-foreground mr-2">MACD</span>
              <div className="flex-1 relative h-10">
                <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                  {/* Zero Line */}
                  <line x1="0" y1="50" x2="100" y2="50" stroke="hsl(var(--border))" strokeWidth="0.5" />
                  {/* Histogram */}
                  {indicatorData.macd.histogram.map((val, i) => {
                    if (isNaN(val)) return null;
                    const x = (i / (indicatorData.macd!.histogram.length - 1)) * 100;
                    const height = Math.abs(val) * 500;
                    const y = val >= 0 ? 50 - height : 50;
                    return (
                      <rect
                        key={i}
                        x={x - 0.5}
                        y={y}
                        width="1"
                        height={height}
                        fill={val >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
                        opacity="0.7"
                      />
                    );
                  })}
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
