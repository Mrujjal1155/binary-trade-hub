import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Maximize2, Minimize2, Wifi, Radio, Timer, BarChart3, X, Pencil, CandlestickChart as CandlestickIcon, TrendingUp, AreaChart, History, Check, Settings } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCandleEngine, TimeframeValue, Candle } from '@/hooks/useCandleEngine';
import { isOTCSymbol } from '@/hooks/useOTCMarketPrices';
import { isForexSymbol } from '@/hooks/useForexRates';
import { useTrading, Trade } from '@/contexts/TradingContext';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import { useChartIndicators } from '@/hooks/useChartIndicators';
import { useChartDrawings } from '@/hooks/useChartDrawings';
import { useChartSettings } from '@/hooks/useChartSettings';
import ChartDrawingTools from './ChartDrawingTools';
import ChartDrawingRenderer from './ChartDrawingRenderer';
import ChartOHLCTooltip from './ChartOHLCTooltip';
import ChartCrosshair from './ChartCrosshair';
import BackToLiveButton from './BackToLiveButton';
import ChartSettingsPanel from './ChartSettingsPanel';
import { RSIPanel, MACDPanel } from './IndicatorPanel';
import ActiveTradeMarker from './ActiveTradeMarker';
import { TradeResultToastContainer, TradeResult } from './TradeResultToast';
import TradeHistoryPopup from './TradeHistoryPopup';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';

interface CandlestickChartProps {
  currentPrice: number;
  symbol?: string;
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({ currentPrice, symbol = 'BTC/USDT' }) => {
  const isMobile = useIsMobile();
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeValue>(60);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);
  const [showIndicatorsMenu, setShowIndicatorsMenu] = useState(false);
  const [enabledIndicators, setEnabledIndicators] = useState<string[]>([]);
  const [showDrawingTools, setShowDrawingTools] = useState(false);
  const [chartType, setChartType] = useState<'candles' | 'line' | 'area'>('candles');
  const [tradesPopupOpen, setTradesPopupOpen] = useState(false);
  const [settingsPanelOpen, setSettingsPanelOpen] = useState(false);
  
  // Chart interaction state - show more candles by default for better view
  const [visibleCandleCount, setVisibleCandleCount] = useState(isMobile ? 25 : 40);
  const [panOffset, setPanOffset] = useState(0);
  const [isAtLive, setIsAtLive] = useState(true);
  const [showZoomIndicator, setShowZoomIndicator] = useState(false);
  const zoomIndicatorTimeout = useRef<NodeJS.Timeout | null>(null);
  const defaultZoomLevel = isMobile ? 25 : 40; // baseline for percentage calculation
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
  
  // Chart settings
  const {
    settings: chartSettings,
    setBullishColor,
    setBearishColor,
    setBackgroundImage,
    setBackgroundOpacity,
    setTimezone,
    setShowGrid,
    setShowPriceScale,
    setShowTimeScale,
    setSmoothAnimations,
    setCandleSpacing,
    setCandleThickness,
    resetToDefaults: resetChartSettings,
    formatTimeInTimezone,
  } = useChartSettings();
  
  // Get open trades for this market
  const { trades, selectedMarket, getOpenTrades } = useTrading();
  const allOpenTrades = getOpenTrades();
  
  // Sound effects
  const { playWinSound, playLossSound, playRefundSound } = useTradeSounds();
  
  // Track which trades we've already played sound for
  const playedSoundsRef = useRef<Set<string>>(new Set());
  
  // Track shown toast results
  const shownToastsRef = useRef<Set<string>>(new Set());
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
  
  // Play sounds and show popup for completed trades
  useEffect(() => {
    const completedTrades = trades.filter(
      trade => trade.market_symbol === symbol && 
      trade.status !== 'open' && 
      trade.closed_at
    );
    
    completedTrades.forEach(trade => {
      const closedTime = new Date(trade.closed_at!).getTime();
      const timeSinceClosed = Date.now() - closedTime;
      
      if (timeSinceClosed < 5000 && !playedSoundsRef.current.has(trade.id)) {
        playedSoundsRef.current.add(trade.id);
        
        // Play sound
        if (trade.status === 'won') {
          playWinSound();
        } else if (trade.status === 'refund') {
          playRefundSound();
        } else {
          playLossSound();
        }
        
        // Show toast popup if not already shown
        if (!shownToastsRef.current.has(trade.id)) {
          shownToastsRef.current.add(trade.id);
          
          const result: TradeResult = {
            id: trade.id,
            status: trade.status as 'won' | 'lost' | 'refund',
            profit: trade.profit || 0,
            amount: trade.amount,
            marketSymbol: trade.market_symbol,
            expiryTime: trade.expiry_time,
            timestamp: Date.now(),
          };
          
          setRecentResults(prev => [...prev, result]);
        }
        
        setTimeout(() => {
          playedSoundsRef.current.delete(trade.id);
        }, 10000);
      }
    });
  }, [trades, symbol, playWinSound, playLossSound, playRefundSound]);

  // Handle toast dismiss
  const handleDismissResult = useCallback((id: string) => {
    setRecentResults(prev => prev.filter(r => r.id !== id));
  }, []);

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

  // Show zoom indicator temporarily
  const showZoomLevel = useCallback(() => {
    setShowZoomIndicator(true);
    if (zoomIndicatorTimeout.current) {
      clearTimeout(zoomIndicatorTimeout.current);
    }
    zoomIndicatorTimeout.current = setTimeout(() => {
      setShowZoomIndicator(false);
    }, 1500);
  }, []);

  // Calculate zoom percentage (higher = more zoomed in)
  const zoomPercentage = useMemo(() => {
    return Math.round((defaultZoomLevel / visibleCandleCount) * 100);
  }, [visibleCandleCount]);

  // Zoom in (show fewer candles) - unlimited zoom, no minimum
  const handleZoomIn = useCallback(() => {
    setVisibleCandleCount(prev => Math.max(1, prev - 5));
    if (isMobile) showZoomLevel();
  }, [isMobile, showZoomLevel]);

  // Zoom out (show more candles) - unlimited zoom, no maximum
  const handleZoomOut = useCallback(() => {
    setVisibleCandleCount(prev => prev + 5);
    if (isMobile) showZoomLevel();
  }, [isMobile, showZoomLevel]);

  // Go back to live
  const goToLive = useCallback(() => {
    setPanOffset(0);
    setIsAtLive(true);
  }, []);

  // Reset chart
  const handleReset = useCallback(() => {
    setVisibleCandleCount(isMobile ? 25 : 40);
    setPanOffset(0);
    setIsAtLive(true);
    setEnabledIndicators([]);
    resetCandles();
  }, [resetCandles, isMobile]);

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
  // Apply candle appearance settings
  const baseGap = 2;
  const candleGap = baseGap + (chartSettings.candleAppearance.spacing - 5) * 0.3;
  const candleWidth = chartWidth / (displayCandles.length + 2);
  const candleBodyWidth = Math.max(
    2,
    (candleWidth - candleGap * 2) * (0.6 + chartSettings.candleAppearance.thickness * 0.04)
  );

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
  // CRITICAL: Include open trade entry prices in the range to ensure lines are visible
  const candlePrices = displayCandles.length > 0 ? displayCandles.flatMap(c => [c.high, c.low]) : [currentPrice];
  
  // Add trade entry prices with extra weight to ensure they're always visible
  const tradePrices = openTrades.map(t => t.entry_price).filter(p => p > 0);
  
  // Combine all prices for range calculation
  const allPrices = [...candlePrices, ...tradePrices];
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const priceRange = maxPrice - minPrice || 1;
  
  // Dynamic padding: increase if trade prices are near edges
  let padding = priceRange * 0.12;
  
  // Extra padding if trades exist to ensure entry lines are well within view
  if (tradePrices.length > 0) {
    const tradeMin = Math.min(...tradePrices);
    const tradeMax = Math.max(...tradePrices);
    const tradeNearEdge = 
      (tradeMin - minPrice) < priceRange * 0.1 || 
      (maxPrice - tradeMax) < priceRange * 0.1;
    if (tradeNearEdge) {
      padding = priceRange * 0.2;
    }
  }
  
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

  // Format time for crosshair - use timezone settings (must be before early return)
  const formatCrosshairTime = useCallback((x: number) => {
    const candleIndex = Math.floor((x / chartWidth) * displayCandles.length);
    if (candleIndex >= 0 && candleIndex < displayCandles.length) {
      const candle = displayCandles[candleIndex];
      return formatTimeInTimezone(candle.time);
    }
    return '';
  }, [chartWidth, displayCandles, formatTimeInTimezone]);

  if (isLoading || displayCandles.length === 0) {
    return (
      <div className="w-full h-full bg-card rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">Loading...</p>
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

  return (
    <div 
      ref={containerRef}
      className={`w-full h-full bg-card rounded-lg flex flex-col select-none touch-none ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}
      style={{ touchAction: 'none' }}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 bg-card/80 border-b border-border/50 flex-wrap gap-2">
        {/* Timeframe Selector with Countdown */}
        <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
          {/* Timeframe Selector */}
          <div className="flex items-center gap-0.5 p-0.5 sm:p-1 rounded-lg bg-secondary/50">
            {timeframes.map((tf) => (
              <button
                key={tf.value}
                onClick={() => setSelectedTimeframe(tf.value)}
                className={`px-1 sm:px-2 py-0.5 sm:py-1 rounded text-[9px] sm:text-xs font-medium transition-all ${
                  selectedTimeframe === tf.value
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
          
          {/* Chart Type Selector */}
          <div className="flex items-center gap-0.5 p-0.5 sm:p-1 rounded-lg bg-secondary/50">
            <button
              onClick={() => setChartType('candles')}
              className={`p-1 sm:p-1.5 rounded transition-all ${
                chartType === 'candles'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
              title="Candlestick Chart"
            >
              <CandlestickIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`p-1 sm:p-1.5 rounded transition-all ${
                chartType === 'line'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
              title="Line Chart"
            >
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => setChartType('area')}
              className={`p-1 sm:p-1.5 rounded transition-all ${
                chartType === 'area'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
              title="Area Chart"
            >
              <AreaChart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
          
          {/* Countdown Timer */}
          <div className={`flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg border transition-all duration-300 ${
            candleTimeRemaining <= selectedTimeframe * 0.2 
              ? 'bg-destructive/20 border-destructive/50' 
              : candleTimeRemaining <= selectedTimeframe * 0.4
                ? 'bg-warning/20 border-warning/50'
                : 'bg-accent/30 border-accent/50'
          }`}>
            <Timer className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${getCountdownColor(candleTimeRemaining, selectedTimeframe)} ${
              candleTimeRemaining <= 5 ? 'animate-pulse' : ''
            }`} />
            <span className={`text-[10px] sm:text-sm font-mono font-bold tabular-nums ${getCountdownColor(candleTimeRemaining, selectedTimeframe)}`}>
              {formatCountdown(candleTimeRemaining)}
            </span>
            <div className="w-10 sm:w-16 h-1.5 sm:h-2 bg-secondary/50 rounded-full overflow-hidden">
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
        <div className="flex items-center gap-1 sm:gap-2">

          {/* Indicators Button - Drawer for Mobile */}
          {isMobile ? (
            <Drawer open={showIndicatorsMenu} onOpenChange={setShowIndicatorsMenu}>
              <DrawerTrigger asChild>
                <button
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
              </DrawerTrigger>
              <DrawerContent className="bg-card border-border">
                <DrawerHeader className="border-b border-border/50">
                  <DrawerTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-primary" />
                    Technical Indicators
                  </DrawerTitle>
                </DrawerHeader>
                <div className="p-4 max-h-[60vh] overflow-y-auto space-y-1">
                  {availableIndicators.map(ind => (
                    <button
                      key={ind.id}
                      onClick={() => toggleIndicator(ind.id)}
                      className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors`}
                          style={{ 
                            borderColor: ind.color,
                            backgroundColor: enabledIndicators.includes(ind.id) ? ind.color : 'transparent'
                          }}
                        >
                          {enabledIndicators.includes(ind.id) && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="text-left">
                          <div className="text-sm font-medium">{ind.name}</div>
                          <div className="text-xs text-muted-foreground">{ind.description}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </DrawerContent>
            </Drawer>
          ) : (
            <Popover open={showIndicatorsMenu} onOpenChange={setShowIndicatorsMenu}>
              <PopoverTrigger asChild>
                <button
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
              </PopoverTrigger>
              <PopoverContent 
                className="w-52 p-0 bg-card border-border z-[9999]" 
                align="end" 
                side="bottom" 
                sideOffset={6}
              >
                <div className="px-3 py-2 border-b border-border flex items-center justify-between">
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
              </PopoverContent>
            </Popover>
          )}

          {/* Trades Button */}
          <button
            onClick={() => setTradesPopupOpen(true)}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors relative"
            title="Trades"
          >
            <History className="w-4 h-4" />
            {allOpenTrades.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-success text-success-foreground text-[9px] font-bold flex items-center justify-center animate-pulse">
                {allOpenTrades.length}
              </span>
            )}
          </button>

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

          {/* Settings Button */}
          <button
            onClick={() => setSettingsPanelOpen(true)}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title="Chart Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={handleReset}
            className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {!isMobile && (
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Chart Settings Panel */}
      <ChartSettingsPanel
        settings={chartSettings}
        onBullishColorChange={setBullishColor}
        onBearishColorChange={setBearishColor}
        onBackgroundImageChange={setBackgroundImage}
        onBackgroundOpacityChange={setBackgroundOpacity}
        onTimezoneChange={setTimezone}
        onShowGridChange={setShowGrid}
        onShowPriceScaleChange={setShowPriceScale}
        onShowTimeScaleChange={setShowTimeScale}
        onSmoothAnimationsChange={setSmoothAnimations}
        onCandleSpacingChange={setCandleSpacing}
        onCandleThicknessChange={setCandleThickness}
        onReset={resetChartSettings}
        onClose={() => setSettingsPanelOpen(false)}
        isOpen={settingsPanelOpen}
        chartType={chartType}
        onChartTypeChange={setChartType}
        enabledIndicators={enabledIndicators}
        onIndicatorToggle={(id) => {
          setEnabledIndicators(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
          );
        }}
      />

      {/* Trade History Popup */}
      <TradeHistoryPopup 
        externalOpen={tradesPopupOpen} 
        onExternalOpenChange={setTradesPopupOpen}
        hideButton={true}
      />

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
        {/* Custom Background Image */}
        {chartSettings.background.imageUrl && (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none transition-opacity duration-300"
            style={{
              backgroundImage: `url(${chartSettings.background.imageUrl})`,
              opacity: chartSettings.background.opacity / 100,
            }}
          />
        )}
        
        {/* Mobile Zoom Indicator */}
        {isMobile && showZoomIndicator && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-background/90 backdrop-blur-sm border border-border rounded-xl px-4 py-2 shadow-lg">
              <div className="text-center">
                <span className="text-2xl font-bold text-foreground tabular-nums">{zoomPercentage}%</span>
                <p className="text-xs text-muted-foreground mt-0.5">Zoom</p>
              </div>
            </div>
          </div>
        )}
        
        {/* Price Labels */}
        {chartSettings.behavior.showPriceScale && (
          <div className="absolute right-1 sm:right-2 top-2 bottom-2 w-14 sm:w-16 flex flex-col justify-between text-[10px] sm:text-xs text-muted-foreground font-mono z-10">
            {[...priceLevels].reverse().map((price, i) => (
              <span key={i} className="text-right">{price >= 1000 ? price.toFixed(2) : price.toFixed(4)}</span>
            ))}
          </div>
        )}

        {/* Info overlay */}
        <div className="absolute top-2 left-2 px-2 py-1 rounded bg-secondary/70 text-muted-foreground text-[10px] font-medium z-10">
          {allCandles.length} candles • {symbol} • {timeframes.find(t => t.value === selectedTimeframe)?.label}
        </div>
        
        {/* OHLC Tooltip */}
        <ChartOHLCTooltip
          candle={hoveredCandle?.candle || null}
          x={hoveredCandle?.x || 0}
          y={hoveredCandle?.y || 0}
          visible={!!hoveredCandle && !isDragging}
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
            {chartSettings.behavior.showGrid && priceLevels.map((price, i) => (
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

            {/* Chart Visualization based on chartType */}
            {chartType === 'candles' ? (
              /* Candlestick Chart */
              displayCandles.map((candle, i) => {
                const x = (i + 1) * candleWidth;
                const isUp = candle.close >= candle.open;
                // Use custom colors from settings
                const color = isUp ? chartSettings.candleColors.bullish : chartSettings.candleColors.bearish;
                const isActiveCandle = i === displayCandles.length - 1 && currentCandle && isAtLive;
                
                const bodyTop = Math.min(priceToY(candle.open), priceToY(candle.close));
                const bodyBottom = Math.max(priceToY(candle.open), priceToY(candle.close));
                const bodyHeight = Math.max(bodyBottom - bodyTop, 1);
                
                // Apply candle thickness from settings
                const adjustedBodyWidth = candleBodyWidth;

                return (
                  <g key={i} className={chartSettings.behavior.smoothAnimations ? 'transition-all duration-150' : ''}>
                    {/* Glow effect for active candle */}
                    {isActiveCandle && chartSettings.behavior.smoothAnimations && (
                      <>
                        <rect
                          x={x - 2}
                          y={bodyTop - 2}
                          width={adjustedBodyWidth + 4}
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
                          width={adjustedBodyWidth + 8}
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
                      x={x + (candleWidth - candleGap * 2 - adjustedBodyWidth) / 2}
                      y={bodyTop}
                      width={adjustedBodyWidth}
                      height={bodyHeight}
                      fill={color}
                      rx="1"
                    />
                  </g>
                );
              })
            ) : chartType === 'area' ? (
              /* Area Chart */
              <>
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.05" />
                  </linearGradient>
                </defs>
                <path
                  d={`M ${candleWidth + candleWidth / 2 - candleGap} ${chartHeight} ` +
                    displayCandles.map((candle, i) => {
                      const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                      return `L ${x} ${priceToY(candle.close)}`;
                    }).join(' ') +
                    ` L ${(displayCandles.length) * candleWidth + candleWidth / 2 - candleGap} ${chartHeight} Z`}
                  fill="url(#areaGradient)"
                />
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={displayCandles.map((candle, i) => {
                    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                    return `${x},${priceToY(candle.close)}`;
                  }).join(' ')}
                />
                {/* Current price dot */}
                {displayCandles.length > 0 && isAtLive && (
                  <circle
                    cx={(displayCandles.length) * candleWidth + candleWidth / 2 - candleGap}
                    cy={priceToY(displayCandles[displayCandles.length - 1].close)}
                    r="5"
                    fill="hsl(var(--primary))"
                  >
                    <animate
                      attributeName="r"
                      values="4;6;4"
                      dur="1s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </>
            ) : (
              /* Line Chart */
              <>
                <polyline
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={displayCandles.map((candle, i) => {
                    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
                    return `${x},${priceToY(candle.close)}`;
                  }).join(' ')}
                />
                {/* Current price dot */}
                {displayCandles.length > 0 && isAtLive && (
                  <circle
                    cx={(displayCandles.length) * candleWidth + candleWidth / 2 - candleGap}
                    cy={priceToY(displayCandles[displayCandles.length - 1].close)}
                    r="5"
                    fill="hsl(var(--primary))"
                  >
                    <animate
                      attributeName="r"
                      values="4;6;4"
                      dur="1s"
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </>
            )}

            {/* Open Trade Markers - Arrow-Based Visualization */}
            {openTrades.map((trade, index) => {
              // Calculate X position based on trade creation time relative to candles
              const tradeTime = new Date(trade.created_at).getTime();
              
              // Find the candle that contains the trade entry time
              let candleIndex = -1;
              for (let i = 0; i < displayCandles.length; i++) {
                const candleStart = displayCandles[i].time;
                const candleEnd = candleStart + selectedTimeframe * 1000;
                if (tradeTime >= candleStart && tradeTime < candleEnd) {
                  candleIndex = i;
                  break;
                }
              }
              
              // If not found in visible candles, use the latest candle (trade is recent)
              const xIndex = candleIndex >= 0 ? candleIndex : displayCandles.length - 1;
              const candleX = (xIndex + 1) * candleWidth + candleWidth / 2 - candleGap;
              
              // CRITICAL: Calculate Y position using the SAME price range as candles
              // Make sure entry price is within visible chart bounds
              const entryPrice = trade.entry_price;
              
              // Clamp entry price to chart bounds for Y calculation
              const clampedEntryPrice = Math.max(chartMin, Math.min(chartMax, entryPrice));
              const entryY = chartHeight - ((clampedEntryPrice - chartMin) / chartRange) * chartHeight;
              
              return (
                <ActiveTradeMarker
                  key={trade.id}
                  trade={trade}
                  entryY={entryY}
                  candleX={candleX}
                  chartWidth={chartWidth}
                  chartHeight={chartHeight}
                  displayPrice={displayPrice}
                  currentTime={currentTime}
                  index={index}
                  isMobile={isMobile}
                  profitPercentage={selectedMarket?.profit_percentage || 80}
                />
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
                
                {/* Entry point price badge on left */}
                <rect
                  x="2"
                  y={priceToY(displayPrice) - (isMobile ? 10 : 12)}
                  width={isMobile ? (displayPrice >= 1000 ? 56 : 50) : (displayPrice >= 1000 ? 64 : 56)}
                  height={isMobile ? 20 : 24}
                  fill="hsl(var(--primary))"
                  rx="4"
                  opacity="0.95"
                >
                  <animate
                    attributeName="opacity"
                    values="0.95;0.7;0.95"
                    dur="1.5s"
                    repeatCount="indefinite"
                  />
                </rect>
                <text
                  x={isMobile ? (displayPrice >= 1000 ? 30 : 27) : (displayPrice >= 1000 ? 34 : 30)}
                  y={priceToY(displayPrice) + (isMobile ? 4 : 5)}
                  textAnchor="middle"
                  fontSize={isMobile ? 10 : 12}
                  fill="white"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {displayPrice >= 1000 ? displayPrice.toFixed(2) : displayPrice.toFixed(4)}
                </text>
                
                {/* Right side price badge */}
                <rect
                  x={chartWidth - 2}
                  y={priceToY(displayPrice) - (isMobile ? 10 : 12)}
                  width={isMobile ? 56 : 68}
                  height={isMobile ? 20 : 24}
                  fill={priceFlash === 'up' ? 'hsl(var(--success))' : priceFlash === 'down' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'}
                  rx="4"
                  className="transition-colors duration-150"
                />
                <text
                  x={chartWidth + (isMobile ? 26 : 32)}
                  y={priceToY(displayPrice) + (isMobile ? 4 : 5)}
                  textAnchor="middle"
                  fontSize={isMobile ? 10 : 12}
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

      {/* Trade Result Toast Popup */}
      <TradeResultToastContainer 
        results={recentResults} 
        onDismiss={handleDismissResult} 
      />
    </div>
  );
};

export default CandlestickChart;
