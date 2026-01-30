import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Maximize2, Minimize2, Wifi, Radio, Timer, BarChart3, X, Pencil } from 'lucide-react';
import { useCandleEngine, TimeframeValue, Candle } from '@/hooks/useCandleEngine';
import { isOTCSymbol } from '@/hooks/useOTCMarketPrices';
import { isForexSymbol } from '@/hooks/useForexRates';
import { useTrading, Trade } from '@/contexts/TradingContext';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import { TradeResultToastContainer, type TradeResult } from './TradeResultToast';
import { useChartIndicators } from '@/hooks/useChartIndicators';
import { useChartDrawings } from '@/hooks/useChartDrawings';
import ChartDrawingTools from './ChartDrawingTools';
import ChartDrawingRenderer from './ChartDrawingRenderer';
import ChartOHLCTooltip from './ChartOHLCTooltip';
import ChartCrosshair from './ChartCrosshair';
import BackToLiveButton from './BackToLiveButton';
import { RSIPanel, MACDPanel } from './IndicatorPanel';

interface CandlestickChartProps {
  currentPrice: number;
  symbol?: string;
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({ currentPrice, symbol = 'BTC/USDT' }) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeValue>(60);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);
  const [showIndicatorsMenu, setShowIndicatorsMenu] = useState(false);
  const [enabledIndicators, setEnabledIndicators] = useState<string[]>([]);
  const [showDrawingTools, setShowDrawingTools] = useState(false);
  
  // Chart interaction state
  const [visibleCandleCount, setVisibleCandleCount] = useState(30);
  const [panOffset, setPanOffset] = useState(0);
  const [isAtLive, setIsAtLive] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  
  // Crosshair and tooltip state
  const [crosshairPos, setCrosshairPos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredCandle, setHoveredCandle] = useState<{ candle: Candle; x: number; y: number } | null>(null);
  const [showCrosshair, setShowCrosshair] = useState(false);
  
  // Refs
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef<number | null>(null);
  const dragStartOffset = useRef<number>(0);
  const lastTouchDistance = useRef<number | null>(null);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  
  // Drawing tools hook
  const {
    drawings,
    activeTool,
    activeDrawing,
    selectedDrawingId,
    drawingColor,
    setActiveTool,
    setDrawingColor,
    handleMouseDown: drawingMouseDown,
    handleMouseMove: drawingMouseMove,
    handleMouseUp: drawingMouseUp,
    selectDrawing,
    deleteDrawing,
    clearAllDrawings,
    undoLastDrawing,
  } = useChartDrawings();
  
  // Get open trades for this market
  const { trades, selectedMarket } = useTrading();
  
  // Sound effects
  const { playWinSound, playLossSound, playRefundSound } = useTradeSounds();
  
  // Track which trades we've already played sound for and shown toast
  const playedSoundsRef = useRef<Set<string>>(new Set());
  const shownToastsRef = useRef<Set<string>>(new Set());
  
  // Track recently completed trades for toast notifications
  const [recentResults, setRecentResults] = useState<TradeResult[]>([]);
  
  // Use unified candle engine
  const {
    candles,
    currentCandle,
    candleTimeRemaining,
    candleProgress,
    priceDirection,
    lastTickTime,
    isLoading,
    dataSource,
    isConnected,
    marketSpeed,
    resetCandles,
  } = useCandleEngine({
    symbol,
    currentPrice,
    timeframe: selectedTimeframe,
    enabled: true,
  });

  // Prevent page zoom on chart container
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const preventZoom = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    const preventWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
      }
    };

    container.addEventListener('touchmove', preventZoom, { passive: false });
    container.addEventListener('gesturestart', preventGesture);
    container.addEventListener('gesturechange', preventGesture);
    container.addEventListener('gestureend', preventGesture);
    container.addEventListener('wheel', preventWheel, { passive: false });

    return () => {
      container.removeEventListener('touchmove', preventZoom);
      container.removeEventListener('gesturestart', preventGesture);
      container.removeEventListener('gesturechange', preventGesture);
      container.removeEventListener('gestureend', preventGesture);
      container.removeEventListener('wheel', preventWheel);
    };
  }, []);

  // Update current time every second for trade countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  // Handle price flash animation
  useEffect(() => {
    if (priceDirection !== 'neutral') {
      setPriceFlash(priceDirection);
      const timeout = setTimeout(() => setPriceFlash(null), 250);
      return () => clearTimeout(timeout);
    }
  }, [priceDirection, lastTickTime]);
  
  // Get open trades for the current market symbol
  const openTrades = useMemo(() => {
    return trades.filter(trade => trade.status === 'open' && trade.market_symbol === symbol);
  }, [trades, symbol]);
  
  // Track completed trades and show result animation
  useEffect(() => {
    const completedTrades = trades.filter(
      trade => trade.market_symbol === symbol && 
      trade.status !== 'open' && 
      trade.closed_at
    );
    
    completedTrades.forEach(trade => {
      const closedTime = new Date(trade.closed_at!).getTime();
      const timeSinceClosed = Date.now() - closedTime;
      
      if (timeSinceClosed < 5000 && !shownToastsRef.current.has(trade.id)) {
        shownToastsRef.current.add(trade.id);
        
        if (!playedSoundsRef.current.has(trade.id)) {
          playedSoundsRef.current.add(trade.id);
          
          if (trade.status === 'won') {
            playWinSound();
          } else if (trade.status === 'refund') {
            playRefundSound();
          } else {
            playLossSound();
          }
          
          setTimeout(() => {
            playedSoundsRef.current.delete(trade.id);
          }, 10000);
        }
        
        setRecentResults(prev => [
          ...prev,
          {
            id: trade.id,
            status: trade.status as 'won' | 'lost' | 'refund',
            profit: trade.profit || 0,
            amount: trade.amount,
            marketSymbol: trade.market_symbol,
            expiryTime: trade.expiry_time,
            timestamp: closedTime
          }
        ]);
        
        setTimeout(() => {
          setRecentResults(prev => prev.filter(r => r.id !== trade.id));
          shownToastsRef.current.delete(trade.id);
        }, 2500);
      }
    });
  }, [trades, symbol, playWinSound, playLossSound, playRefundSound]);

  const timeframes: { label: string; value: TimeframeValue }[] = [
    { label: '5s', value: 5 },
    { label: '15s', value: 15 },
    { label: '30s', value: 30 },
    { label: '1m', value: 60 },
    { label: '5m', value: 300 },
    { label: '15m', value: 900 },
  ];

  // Format countdown display
  const formatCountdown = (seconds: number) => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `00:${seconds.toString().padStart(2, '0')}`;
  };

  // Get countdown color based on remaining time
  const getCountdownColor = (seconds: number, total: number) => {
    const ratio = seconds / total;
    if (ratio <= 0.2) return 'text-destructive';
    if (ratio <= 0.4) return 'text-warning';
    return 'text-accent-foreground';
  };

  // All candles including current
  const allCandles = useMemo(() => 
    currentCandle ? [...candles, currentCandle] : candles,
    [candles, currentCandle]
  );

  // Get visible candles based on zoom level and pan offset
  const displayCandles = useMemo(() => {
    const totalCandles = allCandles.length;
    const endIndex = Math.max(0, totalCandles - panOffset);
    const startIndex = Math.max(0, endIndex - visibleCandleCount);
    return allCandles.slice(startIndex, endIndex);
  }, [allCandles, visibleCandleCount, panOffset]);

  // Calculate indicators
  const indicators = useChartIndicators(displayCandles, enabledIndicators);

  // Toggle indicator
  const toggleIndicator = (indicator: string) => {
    setEnabledIndicators(prev => 
      prev.includes(indicator) 
        ? prev.filter(i => i !== indicator)
        : [...prev, indicator]
    );
  };

  // Indicator definitions
  const availableIndicators = [
    { id: 'ma', name: 'MA (20)', description: 'Moving Average', color: '#fbbf24' },
    { id: 'ema', name: 'EMA (12)', description: 'Exponential MA', color: '#8b5cf6' },
    { id: 'bollinger', name: 'Bollinger', description: 'Bollinger Bands', color: '#06b6d4' },
    { id: 'rsi', name: 'RSI (14)', description: 'Relative Strength Index', color: '#a855f7', panel: true },
    { id: 'macd', name: 'MACD', description: 'MACD (12, 26, 9)', color: '#06b6d4', panel: true },
  ];

  // Check if panel indicators are enabled
  const hasRSI = enabledIndicators.includes('rsi');
  const hasMACD = enabledIndicators.includes('macd');

  // === CHART INTERACTION HANDLERS ===

  // Zoom in (show fewer candles)
  const handleZoomIn = useCallback(() => {
    setVisibleCandleCount(prev => Math.max(10, prev - 5));
  }, []);

  // Zoom out (show more candles)
  const handleZoomOut = useCallback(() => {
    setVisibleCandleCount(prev => Math.min(80, prev + 5));
  }, []);

  // Go back to live
  const goToLive = useCallback(() => {
    setPanOffset(0);
    setIsAtLive(true);
  }, []);

  // Reset chart
  const handleReset = useCallback(() => {
    setVisibleCandleCount(30);
    setPanOffset(0);
    setIsAtLive(true);
    setEnabledIndicators([]);
    resetCandles();
  }, [resetCandles]);

  // Handle mouse wheel for zoom/pan
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.ctrlKey || e.metaKey) {
      // Zoom
      if (e.deltaY < 0) {
        handleZoomIn();
      } else {
        handleZoomOut();
      }
    } else {
      // Pan horizontally
      const panAmount = Math.ceil(Math.abs(e.deltaY) / 30);
      const maxPan = Math.max(0, allCandles.length - visibleCandleCount);
      
      if (e.deltaY > 0) {
        // Scroll down = pan left (older candles)
        setPanOffset(prev => {
          const newOffset = Math.min(maxPan, prev + panAmount);
          setIsAtLive(newOffset === 0);
          return newOffset;
        });
      } else {
        // Scroll up = pan right (newer candles)
        setPanOffset(prev => {
          const newOffset = Math.max(0, prev - panAmount);
          setIsAtLive(newOffset === 0);
          return newOffset;
        });
      }
    }
  }, [handleZoomIn, handleZoomOut, allCandles.length, visibleCandleCount]);

  // Chart dimensions
  const chartWidth = 800;
  const chartHeight = 350;
  const candleWidth = chartWidth / (displayCandles.length + 2);
  const candleGap = 2;

  // Mouse drag handlers
  const handleChartMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0 || activeTool !== 'none') return;
    dragStartX.current = e.clientX;
    dragStartOffset.current = panOffset;
    setIsDragging(true);
  }, [panOffset, activeTool]);

  const handleChartMouseMove = useCallback((e: React.MouseEvent) => {
    // Handle dragging for pan
    if (isDragging && dragStartX.current !== null && activeTool === 'none') {
      const deltaX = e.clientX - dragStartX.current;
      const candlesDelta = Math.round(deltaX / (candleWidth * 0.8));
      const maxPan = Math.max(0, allCandles.length - visibleCandleCount);
      const newOffset = Math.max(0, Math.min(maxPan, dragStartOffset.current - candlesDelta));

      setPanOffset(newOffset);
      setIsAtLive(newOffset === 0);
    }
  }, [isDragging, candleWidth, allCandles.length, visibleCandleCount, activeTool]);

  const handleChartMouseUp = useCallback(() => {
    dragStartX.current = null;
    setIsDragging(false);
  }, []);

  // Touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (activeTool !== 'none') return;
    
    if (e.touches.length === 1) {
      // Single finger - pan or long press for crosshair
      dragStartX.current = e.touches[0].clientX;
      dragStartOffset.current = panOffset;
      setIsDragging(true);
      
      // Long press timer for crosshair
      longPressTimer.current = setTimeout(() => {
        setShowCrosshair(true);
        setIsDragging(false);
      }, 500);
    } else if (e.touches.length === 2) {
      // Two fingers - pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );
      lastTouchDistance.current = distance;
      setIsDragging(false);
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
      }
    }
  }, [panOffset, activeTool]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
    
    if (e.touches.length === 1) {
      if (showCrosshair) {
        // Update crosshair position
        if (svgRef.current) {
          const rect = svgRef.current.getBoundingClientRect();
          const x = ((e.touches[0].clientX - rect.left) / rect.width) * chartWidth;
          const y = ((e.touches[0].clientY - rect.top) / rect.height) * chartHeight;
          setCrosshairPos({ x, y });
        }
      } else if (isDragging && dragStartX.current !== null) {
        // Pan
        const deltaX = e.touches[0].clientX - dragStartX.current;
        const candlesDelta = Math.round(deltaX / (candleWidth * 0.8));
        const maxPan = Math.max(0, allCandles.length - visibleCandleCount);
        const newOffset = Math.max(0, Math.min(maxPan, dragStartOffset.current - candlesDelta));

        setPanOffset(newOffset);
        setIsAtLive(newOffset === 0);
      }
    } else if (e.touches.length === 2 && lastTouchDistance.current !== null) {
      // Pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );
      
      const scale = distance / lastTouchDistance.current;
      
      if (Math.abs(scale - 1) > 0.05) {
        if (scale > 1) {
          handleZoomIn();
        } else {
          handleZoomOut();
        }
        lastTouchDistance.current = distance;
      }
    }
  }, [showCrosshair, isDragging, candleWidth, allCandles.length, visibleCandleCount, handleZoomIn, handleZoomOut, chartWidth, chartHeight]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
    dragStartX.current = null;
    lastTouchDistance.current = null;
    setIsDragging(false);
    setShowCrosshair(false);
    setCrosshairPos(null);
  }, []);

  // Calculate price range for coordinate conversion
  const prices = displayCandles.length > 0 ? displayCandles.flatMap(c => [c.high, c.low]) : [currentPrice];
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const padding = priceRange * 0.1;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const chartRange = chartMax - chartMin;

  const priceToY = useCallback((price: number) => {
    return chartHeight - ((price - chartMin) / chartRange) * chartHeight;
  }, [chartMin, chartRange, chartHeight]);

  const yToPrice = useCallback((y: number) => {
    return chartMax - (y / chartHeight) * chartRange;
  }, [chartMax, chartRange, chartHeight]);

  // SVG coordinate helpers for mouse events
  const getSvgCoordinates = useCallback((event: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return { x: 0, y: 0, price: 0 };
    
    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * chartWidth;
    const y = ((event.clientY - rect.top) / rect.height) * chartHeight;
    const price = yToPrice(y);
    
    return { x, y, price };
  }, [chartWidth, chartHeight, yToPrice]);

  // Mouse event handlers for drawing and crosshair
  const handleSvgMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTool !== 'none') {
      const coords = getSvgCoordinates(e);
      drawingMouseDown(coords.x, coords.y, coords.price);
    } else {
      handleChartMouseDown(e);
    }
  }, [getSvgCoordinates, drawingMouseDown, activeTool, handleChartMouseDown]);

  const handleSvgMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getSvgCoordinates(e);
    
    // Update crosshair position on hover
    setCrosshairPos({ x: coords.x, y: coords.y });
    
    // Find hovered candle
    const candleIndex = Math.floor((coords.x / chartWidth) * displayCandles.length) - 1;
    if (candleIndex >= 0 && candleIndex < displayCandles.length) {
      setHoveredCandle({
        candle: displayCandles[candleIndex],
        x: e.clientX,
        y: e.clientY
      });
    } else {
      setHoveredCandle(null);
    }
    
    if (activeTool !== 'none') {
      drawingMouseMove(coords.x, coords.y, coords.price);
    } else if (isDragging) {
      handleChartMouseMove(e);
    }
  }, [getSvgCoordinates, drawingMouseMove, activeTool, isDragging, handleChartMouseMove, chartWidth, displayCandles]);

  const handleSvgMouseUp = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (activeTool !== 'none') {
      const coords = getSvgCoordinates(e);
      drawingMouseUp(coords.x, coords.y, coords.price);
    }
    handleChartMouseUp();
  }, [getSvgCoordinates, drawingMouseUp, activeTool, handleChartMouseUp]);

  const handleSvgMouseLeave = useCallback(() => {
    setCrosshairPos(null);
    setHoveredCandle(null);
    handleChartMouseUp();
  }, [handleChartMouseUp]);

  if (isLoading || displayCandles.length === 0) {
    return (
      <div className="w-full h-full bg-card rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  // Price levels for grid
  const priceLevels: number[] = [];
  const levelCount = 5;
  for (let i = 0; i <= levelCount; i++) {
    const price = chartMin + (chartRange * i) / levelCount;
    priceLevels.push(price);
  }

  const displayPrice = currentCandle?.close || currentPrice;
  
  // Format time for crosshair
  const formatCrosshairTime = (x: number) => {
    const candleIndex = Math.floor((x / chartWidth) * displayCandles.length);
    if (candleIndex >= 0 && candleIndex < displayCandles.length) {
      const candle = displayCandles[candleIndex];
      const date = new Date(candle.time);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    }
    return '';
  };

  return (
    <div 
      ref={containerRef}
      className={`w-full h-full bg-card rounded-lg flex flex-col select-none touch-none ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}
      style={{ touchAction: 'none' }}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 bg-card/80 border-b border-border/50 flex-wrap gap-2">
        {/* Timeframe Selector with Countdown */}
        <div className="flex items-center gap-2">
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
          
          {/* Countdown Timer */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all duration-300 ${
            candleTimeRemaining <= selectedTimeframe * 0.2 
              ? 'bg-destructive/20 border-destructive/50' 
              : candleTimeRemaining <= selectedTimeframe * 0.4
                ? 'bg-warning/20 border-warning/50'
                : 'bg-accent/30 border-accent/50'
          }`}>
            <Timer className={`w-3.5 h-3.5 ${getCountdownColor(candleTimeRemaining, selectedTimeframe)} ${
              candleTimeRemaining <= 5 ? 'animate-pulse' : ''
            }`} />
            <span className={`text-sm font-mono font-bold tabular-nums ${getCountdownColor(candleTimeRemaining, selectedTimeframe)}`}>
              {formatCountdown(candleTimeRemaining)}
            </span>
            <div className="w-16 h-2 bg-secondary/50 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-75 ease-linear rounded-full ${
                  candleTimeRemaining <= selectedTimeframe * 0.2 
                    ? 'bg-destructive' 
                    : candleTimeRemaining <= selectedTimeframe * 0.4
                      ? 'bg-warning'
                      : 'bg-primary'
                }`}
                style={{ width: `${100 - candleProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Data Source Indicator */}
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium ${
          dataSource === 'otc'
            ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
            : dataSource === 'forex'
              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
              : dataSource === 'binance'
                ? 'bg-success/20 text-success border border-success/30'
                : 'bg-warning/20 text-warning border border-warning/30'
        }`}>
          {dataSource === 'otc' ? (
            <>
              <Radio className="w-3 h-3 animate-pulse" />
              <span className="hidden sm:inline">OTC · 24/7</span>
              <span className="sm:hidden">OTC</span>
            </>
          ) : dataSource === 'forex' ? (
            <>
              <Radio className="w-3 h-3 animate-pulse" />
              <span className="hidden sm:inline">Forex Live</span>
              <span className="sm:hidden">FX</span>
            </>
          ) : dataSource === 'binance' ? (
            <>
              <Wifi className="w-3 h-3" />
              <span className="hidden sm:inline">Binance Live</span>
              <span className="sm:hidden">Live</span>
            </>
          ) : (
            <>
              <Radio className="w-3 h-3 animate-pulse" />
              <span className="hidden sm:inline">Simulated</span>
              <span className="sm:hidden">Sim</span>
            </>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <button
            onClick={handleZoomOut}
            disabled={visibleCandleCount >= 80}
            className="w-7 h-7 rounded-full bg-secondary/80 hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center text-foreground font-bold text-lg"
            title="Zoom Out"
          >
            −
          </button>
          
          <div className="relative w-20 sm:w-28">
            <input
              type="range"
              min="10"
              max="80"
              step="5"
              value={80 - visibleCandleCount + 10}
              onChange={(e) => setVisibleCandleCount(80 - parseInt(e.target.value) + 10)}
              className="w-full h-2 bg-secondary/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md"
            />
          </div>
          
          <button
            onClick={handleZoomIn}
            disabled={visibleCandleCount <= 10}
            className="w-7 h-7 rounded-full bg-secondary/80 hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center text-foreground font-bold text-lg"
            title="Zoom In"
          >
            +
          </button>

          <div className="w-px h-6 bg-border/50 mx-1" />

          {/* Indicators Button */}
          <div className="relative">
            <button
              onClick={() => setShowIndicatorsMenu(!showIndicatorsMenu)}
              className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                enabledIndicators.length > 0 
                  ? 'bg-primary/20 text-primary border border-primary/30' 
                  : 'bg-secondary/50 hover:bg-secondary'
              }`}
              title="Indicators"
            >
              <BarChart3 className="w-4 h-4" />
              {enabledIndicators.length > 0 && (
                <span className="text-xs font-bold">{enabledIndicators.length}</span>
              )}
            </button>
            
            {showIndicatorsMenu && (
              <div className="absolute top-full right-0 mt-1 w-48 bg-card border border-border rounded-lg shadow-xl z-50 py-2">
                <div className="px-3 py-1.5 border-b border-border flex items-center justify-between">
                  <span className="text-sm font-medium">Indicators</span>
                  <button 
                    onClick={() => setShowIndicatorsMenu(false)}
                    className="p-1 hover:bg-secondary rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                {availableIndicators.map(ind => (
                  <button
                    key={ind.id}
                    onClick={() => toggleIndicator(ind.id)}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-secondary/50 transition-colors ${
                      enabledIndicators.includes(ind.id) ? 'bg-secondary/30' : ''
                    }`}
                  >
                    <div 
                      className="w-3 h-3 rounded-full border-2"
                      style={{ 
                        borderColor: ind.color,
                        backgroundColor: enabledIndicators.includes(ind.id) ? ind.color : 'transparent'
                      }}
                    />
                    <div>
                      <div className="text-sm font-medium">{ind.name}</div>
                      <div className="text-xs text-muted-foreground">{ind.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Drawing Tools Button */}
          <button
            onClick={() => setShowDrawingTools(!showDrawingTools)}
            className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${
              showDrawingTools || drawings.length > 0
                ? 'bg-warning/20 text-warning border border-warning/30' 
                : 'bg-secondary/50 hover:bg-secondary'
            }`}
            title="Drawing Tools"
          >
            <Pencil className="w-4 h-4" />
            {drawings.length > 0 && (
              <span className="text-xs font-bold">{drawings.length}</span>
            )}
          </button>

          <button
            onClick={handleReset}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Drawing Tools Panel */}
      {showDrawingTools && (
        <div className="px-2 py-1.5 border-b border-border/50 overflow-x-auto">
          <ChartDrawingTools
            activeTool={activeTool}
            setActiveTool={setActiveTool}
            drawingColor={drawingColor}
            setDrawingColor={setDrawingColor}
            onUndo={undoLastDrawing}
            onClearAll={clearAllDrawings}
            hasDrawings={drawings.length > 0}
          />
        </div>
      )}

      {/* Active Indicators Legend */}
      {enabledIndicators.length > 0 && (
        <div className="px-2 py-1 border-b border-border/50 flex items-center gap-2 flex-wrap">
          {availableIndicators.filter(i => enabledIndicators.includes(i.id)).map(ind => (
            <div 
              key={ind.id}
              className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs"
              style={{ backgroundColor: `${ind.color}20`, color: ind.color }}
            >
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ind.color }} />
              <span>{ind.name}</span>
              <button 
                onClick={() => toggleIndicator(ind.id)}
                className="ml-1 hover:opacity-70"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Chart Area */}
      <div className="flex-1 p-2 sm:p-4 relative overflow-hidden">
        {/* Price Labels */}
        <div className="absolute right-1 sm:right-2 top-2 bottom-2 w-14 sm:w-16 flex flex-col justify-between text-[10px] sm:text-xs text-muted-foreground font-mono z-10">
          {[...priceLevels].reverse().map((price, i) => (
            <span key={i} className="text-right">{price >= 1000 ? price.toFixed(2) : price.toFixed(4)}</span>
          ))}
        </div>

        {/* Info overlay */}
        <div className="absolute top-2 left-2 px-2 py-1 rounded bg-secondary/70 text-muted-foreground text-[10px] font-medium z-10">
          {displayCandles.length} ক্যান্ডেল • {symbol}
        </div>
        
        {/* OHLC Tooltip */}
        <ChartOHLCTooltip
          candle={hoveredCandle?.candle || null}
          x={hoveredCandle?.x || 0}
          y={hoveredCandle?.y || 0}
          visible={!!hoveredCandle && !isDragging}
        />
        
        {/* Toast Notifications for Trade Results */}
        <TradeResultToastContainer 
          results={recentResults} 
          onDismiss={(id) => setRecentResults(prev => prev.filter(r => r.id !== id))} 
        />
        
        {/* Back to Live Button */}
        <BackToLiveButton visible={!isAtLive} onClick={goToLive} />

        {/* Chart SVG */}
        <div className="w-full h-full pr-14 sm:pr-20">
          <svg 
            ref={svgRef}
            viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
            className={`w-full h-full ${activeTool !== 'none' ? 'cursor-crosshair' : isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            preserveAspectRatio="none"
            onMouseDown={handleSvgMouseDown}
            onMouseMove={handleSvgMouseMove}
            onMouseUp={handleSvgMouseUp}
            onMouseLeave={handleSvgMouseLeave}
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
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

            {/* Current Time Vertical Line */}
            {isAtLive && (
              <line
                x1={chartWidth - candleWidth}
                y1={0}
                x2={chartWidth - candleWidth}
                y2={chartHeight}
                stroke="hsl(var(--primary))"
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.3"
              />
            )}

            {/* Bollinger Bands */}
            {indicators.bollinger && (
              <>
                <polyline
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="1"
                  strokeOpacity="0.7"
                  points={displayCandles.map((_, i) => {
                    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                    const val = indicators.bollinger!.upper[i];
                    if (isNaN(val)) return '';
                    return `${x},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="1"
                  strokeOpacity="0.7"
                  points={displayCandles.map((_, i) => {
                    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                    const val = indicators.bollinger!.lower[i];
                    if (isNaN(val)) return '';
                    return `${x},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="1.5"
                  strokeOpacity="0.9"
                  strokeDasharray="3 2"
                  points={displayCandles.map((_, i) => {
                    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                    const val = indicators.bollinger!.middle[i];
                    if (isNaN(val)) return '';
                    return `${x},${priceToY(val)}`;
                  }).filter(Boolean).join(' ')}
                />
              </>
            )}

            {/* MA Line */}
            {indicators.ma && (
              <polyline
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.5"
                points={displayCandles.map((_, i) => {
                  const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                  const val = indicators.ma![i];
                  if (isNaN(val)) return '';
                  return `${x},${priceToY(val)}`;
                }).filter(Boolean).join(' ')}
              />
            )}

            {/* EMA Line */}
            {indicators.ema && (
              <polyline
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="1.5"
                points={displayCandles.map((_, i) => {
                  const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                  const val = indicators.ema![i];
                  if (isNaN(val)) return '';
                  return `${x},${priceToY(val)}`;
                }).filter(Boolean).join(' ')}
              />
            )}

            {/* Candles */}
            {displayCandles.map((candle, i) => {
              const x = (i + 1) * candleWidth;
              const isUp = candle.close >= candle.open;
              const color = isUp ? 'hsl(var(--success))' : 'hsl(var(--destructive))';
              const isActiveCandle = i === displayCandles.length - 1 && currentCandle && isAtLive;
              
              const bodyTop = Math.min(priceToY(candle.open), priceToY(candle.close));
              const bodyBottom = Math.max(priceToY(candle.open), priceToY(candle.close));
              const bodyHeight = Math.max(bodyBottom - bodyTop, 1);

              return (
                <g key={i}>
                  {/* Glow effect for active candle */}
                  {isActiveCandle && (
                    <>
                      <rect
                        x={x - 2}
                        y={bodyTop - 2}
                        width={Math.max(candleWidth - candleGap * 2, 2) + 4}
                        height={bodyHeight + 4}
                        fill="none"
                        stroke={color}
                        strokeWidth="2"
                        rx="2"
                        opacity="0.4"
                      >
                        <animate
                          attributeName="opacity"
                          values="0.4;0.2;0.4"
                          dur="1s"
                          repeatCount="indefinite"
                        />
                      </rect>
                      <rect
                        x={x - 4}
                        y={bodyTop - 4}
                        width={Math.max(candleWidth - candleGap * 2, 2) + 8}
                        height={bodyHeight + 8}
                        fill="none"
                        stroke={color}
                        strokeWidth="1"
                        rx="3"
                        opacity="0.2"
                      >
                        <animate
                          attributeName="opacity"
                          values="0.2;0.05;0.2"
                          dur="1.5s"
                          repeatCount="indefinite"
                        />
                      </rect>
                    </>
                  )}
                  {/* Wick */}
                  <line
                    x1={x + candleWidth / 2 - candleGap}
                    y1={priceToY(candle.high)}
                    x2={x + candleWidth / 2 - candleGap}
                    y2={priceToY(candle.low)}
                    stroke={color}
                    strokeWidth={isActiveCandle ? "1.5" : "1"}
                  />
                  {/* Body */}
                  <rect
                    x={x}
                    y={bodyTop}
                    width={Math.max(candleWidth - candleGap * 2, 2)}
                    height={bodyHeight}
                    fill={color}
                    rx="1"
                    className={isActiveCandle ? 'transition-all duration-150' : ''}
                  />
                </g>
              );
            })}

            {/* Trade Entry Markers */}
            {openTrades.length > 0 && openTrades.map((trade) => {
              const entryY = priceToY(trade.entry_price);
              const isCall = trade.direction === 'call';
              const tradeColor = isCall ? '#22c55e' : '#ef4444';
              
              const createdAt = new Date(trade.created_at).getTime();
              const expiryAt = createdAt + trade.expiry_time * 1000;
              const remainingMs = Math.max(0, expiryAt - currentTime);
              const remainingSeconds = Math.ceil(remainingMs / 1000);
              const minutes = Math.floor(remainingSeconds / 60);
              const seconds = remainingSeconds % 60;
              const timeDisplay = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
              
              const priceDiff = displayPrice - trade.entry_price;
              const isWinning = isCall ? priceDiff > 0 : priceDiff < 0;
              const potentialProfit = isWinning ? trade.amount * 0.9 : -trade.amount;
              const plDisplay = potentialProfit >= 0 ? `+${potentialProfit.toFixed(2)}` : potentialProfit.toFixed(2);
              
              const markerX = chartWidth - 180;
              const clampedTimerY = Math.max(15, Math.min(chartHeight - 15, entryY));
              const clampedResultY = Math.max(50, Math.min(chartHeight - 50, entryY));
              
              return (
                <g key={trade.id}>
                  <line
                    x1="0"
                    y1={entryY}
                    x2={chartWidth}
                    y2={entryY}
                    stroke={tradeColor}
                    strokeWidth="2"
                    strokeDasharray="6 4"
                    opacity="0.7"
                  />
                  
                  <line
                    x1={markerX + 20}
                    y1={0}
                    x2={markerX + 20}
                    y2={chartHeight}
                    stroke="#888888"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.5"
                  />
                  
                  <circle
                    cx={markerX + 20}
                    cy={entryY}
                    r="14"
                    fill="none"
                    stroke={tradeColor}
                    strokeWidth="3"
                    opacity="0.8"
                  >
                    <animate
                      attributeName="r"
                      values="14;28;14"
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.8;0;0.8"
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  
                  <circle
                    cx={markerX + 20}
                    cy={entryY}
                    r="14"
                    fill={tradeColor}
                    stroke="white"
                    strokeWidth="2"
                  />
                  
                  <path
                    d={isCall 
                      ? `M${markerX + 20},${entryY - 6} L${markerX + 14},${entryY + 4} L${markerX + 26},${entryY + 4} Z`
                      : `M${markerX + 20},${entryY + 6} L${markerX + 14},${entryY - 4} L${markerX + 26},${entryY - 4} Z`
                    }
                    fill="white"
                  />
                  
                  <rect
                    x={markerX + 40}
                    y={clampedTimerY - 12}
                    width="50"
                    height="24"
                    fill="#374151"
                    rx="4"
                  />
                  <text
                    x={markerX + 65}
                    y={clampedTimerY + 5}
                    textAnchor="middle"
                    fontSize="12"
                    fill="white"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {timeDisplay}
                  </text>
                  
                  <rect
                    x={0}
                    y={entryY - 12}
                    width="75"
                    height="24"
                    fill={tradeColor}
                    rx="4"
                  />
                  <text
                    x={37.5}
                    y={entryY + 5}
                    textAnchor="middle"
                    fontSize="10"
                    fill="white"
                    fontWeight="bold"
                  >
                    {trade.entry_price >= 1000 
                      ? trade.entry_price.toFixed(2)
                      : trade.entry_price.toFixed(4)
                    }
                  </text>
                  
                  <rect
                    x={markerX - 100}
                    y={clampedResultY - 40}
                    width="100"
                    height="80"
                    fill="rgba(0,0,0,0.85)"
                    stroke={tradeColor}
                    strokeWidth="2"
                    rx="8"
                  />
                  <text
                    x={markerX - 50}
                    y={clampedResultY - 20}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#9ca3af"
                  >
                    ${trade.amount.toFixed(2)}
                  </text>
                  <text
                    x={markerX - 50}
                    y={clampedResultY + 2}
                    textAnchor="middle"
                    fontSize="14"
                    fill={tradeColor}
                    fontWeight="bold"
                  >
                    {isCall ? '📈 CALL' : '📉 PUT'}
                  </text>
                  <text
                    x={markerX - 50}
                    y={clampedResultY + 25}
                    textAnchor="middle"
                    fontSize="13"
                    fill={isWinning ? '#22c55e' : '#ef4444'}
                    fontWeight="bold"
                  >
                    {plDisplay}
                  </text>
                </g>
              );
            })}

            {/* Current Price Line */}
            {currentCandle && isAtLive && (
              <>
                <line
                  x1="0"
                  y1={priceToY(displayPrice)}
                  x2={chartWidth}
                  y2={priceToY(displayPrice)}
                  stroke={priceFlash === 'up' ? 'hsl(var(--success))' : priceFlash === 'down' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                  strokeWidth="1.5"
                  strokeDasharray="4 2"
                  opacity="0.9"
                  className="transition-colors duration-150"
                />
                
                <rect
                  x="2"
                  y={priceToY(displayPrice) - 10}
                  width="40"
                  height="20"
                  fill="hsl(var(--primary))"
                  rx="4"
                  opacity="0.9"
                >
                  <animate
                    attributeName="opacity"
                    values="0.9;0.6;0.9"
                    dur="1.5s"
                    repeatCount="indefinite"
                  />
                </rect>
                <text
                  x="22"
                  y={priceToY(displayPrice) + 4}
                  textAnchor="middle"
                  fontSize="9"
                  fill="white"
                  fontWeight="bold"
                >
                  ENTRY
                </text>
                
                <rect
                  x={chartWidth - 70}
                  y={priceToY(displayPrice) - 10}
                  width="68"
                  height="20"
                  fill={priceFlash === 'up' ? 'hsl(var(--success))' : priceFlash === 'down' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                  rx="4"
                  className="transition-colors duration-150"
                />
                <text
                  x={chartWidth - 36}
                  y={priceToY(displayPrice) + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fill="white"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {displayPrice >= 1000 ? displayPrice.toFixed(2) : displayPrice.toFixed(4)}
                </text>
              </>
            )}

            {/* Drawing Layer */}
            <ChartDrawingRenderer
              drawings={drawings}
              activeDrawing={activeDrawing}
              selectedDrawingId={selectedDrawingId}
              chartWidth={chartWidth}
              chartHeight={chartHeight}
              chartMin={chartMin}
              chartMax={chartMax}
              onSelectDrawing={selectDrawing}
              onDeleteDrawing={deleteDrawing}
            />

            {/* Crosshair on hover (desktop only) */}
            {crosshairPos && !isDragging && activeTool === 'none' && (
              <ChartCrosshair
                x={crosshairPos.x}
                y={crosshairPos.y}
                chartWidth={chartWidth}
                chartHeight={chartHeight}
                price={yToPrice(crosshairPos.y)}
                time={formatCrosshairTime(crosshairPos.x)}
                visible={true}
                color="#6366f1"
              />
            )}

            {/* Mobile Long Press Crosshair */}
            {showCrosshair && crosshairPos && (
              <ChartCrosshair
                x={crosshairPos.x}
                y={crosshairPos.y}
                chartWidth={chartWidth}
                chartHeight={chartHeight}
                price={yToPrice(crosshairPos.y)}
                time={formatCrosshairTime(crosshairPos.x)}
                visible={true}
                color="#f59e0b"
              />
            )}
          </svg>
        </div>
      </div>

      {/* RSI Sub-Panel */}
      {hasRSI && indicators.rsi && (
        <RSIPanel
          data={indicators.rsi}
          width={chartWidth}
          height={60}
          candleWidth={candleWidth}
          candleGap={candleGap}
        />
      )}

      {/* MACD Sub-Panel */}
      {hasMACD && indicators.macd && (
        <MACDPanel
          data={indicators.macd}
          width={chartWidth}
          height={70}
          candleWidth={candleWidth}
          candleGap={candleGap}
        />
      )}
    </div>
  );
};

export default CandlestickChart;
