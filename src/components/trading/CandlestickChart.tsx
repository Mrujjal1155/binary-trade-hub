import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2, Wifi, WifiOff, Radio, ArrowUp, ArrowDown } from 'lucide-react';
import { useBinanceKlines, supportsRealKlines, supportsRealTimeframe, toBinanceInterval, Candle } from '@/hooks/useBinanceKlines';
import { isForexSymbol } from '@/hooks/useForexRates';
import { useTrading, Trade } from '@/contexts/TradingContext';
import { useTradeSounds } from '@/hooks/useTradeSounds';

interface CandlestickChartProps {
  currentPrice: number;
  symbol?: string; // e.g., 'BTC/USDT'
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({ currentPrice, symbol = 'BTC/USDT' }) => {
  const [selectedTimeframe, setSelectedTimeframe] = useState(60); // seconds
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visibleCandleCount, setVisibleCandleCount] = useState(30);
  const [currentTime, setCurrentTime] = useState(Date.now());
  
  // Get open trades for this market
  const { trades, selectedMarket } = useTrading();
  
  // Sound effects
  const { playWinSound, playLossSound, playRefundSound } = useTradeSounds();
  
  // Track which trades we've already played sound for
  const playedSoundsRef = useRef<Set<string>>(new Set());
  
  // Simulated candles for non-supported timeframes/symbols
  const [simulatedCandles, setSimulatedCandles] = useState<Candle[]>([]);
  const [simulatedCurrentCandle, setSimulatedCurrentCandle] = useState<Candle | null>(null);
  
  // Track recently completed trades for result animation
  const [recentResults, setRecentResults] = useState<{id: string; status: 'won' | 'lost' | 'refund'; profit: number; amount: number; timestamp: number}[]>([]);
  
  // Update current time every second for countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  // Get open trades for the current market symbol
  const openTrades = useMemo(() => {
    const open = trades.filter(trade => trade.status === 'open' && trade.market_symbol === symbol);
    return open;
  }, [trades, symbol]);
  
  // Track completed trades and show result animation
  useEffect(() => {
    const completedTrades = trades.filter(
      trade => trade.market_symbol === symbol && 
      trade.status !== 'open' && 
      trade.closed_at
    );
    
    // Check for newly completed trades
    completedTrades.forEach(trade => {
      const closedTime = new Date(trade.closed_at!).getTime();
      const timeSinceClosed = Date.now() - closedTime;
      
      // Only show result for trades closed within last 5 seconds
      if (timeSinceClosed < 5000 && !recentResults.find(r => r.id === trade.id)) {
        // Play sound effect (only once per trade)
        if (!playedSoundsRef.current.has(trade.id)) {
          playedSoundsRef.current.add(trade.id);
          
          if (trade.status === 'won') {
            playWinSound();
          } else if (trade.status === 'refund') {
            playRefundSound();
          } else {
            playLossSound();
          }
          
          // Clean up old entries after 10 seconds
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
            timestamp: closedTime
          }
        ]);
        
        // Remove after 4 seconds
        setTimeout(() => {
          setRecentResults(prev => prev.filter(r => r.id !== trade.id));
        }, 4000);
      }
    });
  }, [trades, symbol, playWinSound, playLossSound, playRefundSound]);

  const timeframes = [
    { label: '5s', value: 5 },
    { label: '15s', value: 15 },
    { label: '30s', value: 30 },
    { label: '1m', value: 60 },
    { label: '5m', value: 300 },
    { label: '15m', value: 900 },
  ];

  // Check if symbol is forex
  const isForex = isForexSymbol(symbol);

  // Check if we can use real Binance data (crypto only)
  const canUseRealData = !isForex && supportsRealKlines(symbol) && supportsRealTimeframe(selectedTimeframe);
  const binanceInterval = toBinanceInterval(selectedTimeframe);

  // Fetch real data from Binance
  const {
    candles: realCandles,
    currentCandle: realCurrentCandle,
    isLoading,
    isRealData,
    isConnected,
  } = useBinanceKlines({
    symbol,
    interval: binanceInterval,
    enabled: canUseRealData,
  });

  // Initialize simulated candles for non-supported timeframes
  const initializeSimulatedCandles = useCallback(() => {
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
    
    setSimulatedCandles(initialCandles);
    setSimulatedCurrentCandle({
      time: Date.now(),
      open: price,
      high: price,
      low: price,
      close: price,
    });
  }, [currentPrice, selectedTimeframe]);

  // Initialize simulated candles when needed
  useEffect(() => {
    if (!canUseRealData && currentPrice > 0) {
      initializeSimulatedCandles();
    }
  }, [selectedTimeframe, canUseRealData, symbol]);

  // Update simulated current candle with live price
  useEffect(() => {
    if (canUseRealData || !simulatedCurrentCandle) return;

    setSimulatedCurrentCandle(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        close: currentPrice,
        high: Math.max(prev.high, currentPrice),
        low: Math.min(prev.low, currentPrice),
      };
    });
  }, [currentPrice, canUseRealData]);

  // Add new simulated candle based on timeframe
  useEffect(() => {
    if (canUseRealData) return;

    const interval = setInterval(() => {
      if (simulatedCurrentCandle) {
        setSimulatedCandles(prev => [...prev.slice(-59), simulatedCurrentCandle]);
        setSimulatedCurrentCandle({
          time: Date.now(),
          open: currentPrice,
          high: currentPrice,
          low: currentPrice,
          close: currentPrice,
        });
      }
    }, selectedTimeframe * 1000);

    return () => clearInterval(interval);
  }, [simulatedCurrentCandle, currentPrice, selectedTimeframe, canUseRealData]);

  // Determine which candles to use
  const candles = canUseRealData ? realCandles : simulatedCandles;
  const currentCandle = canUseRealData ? realCurrentCandle : simulatedCurrentCandle;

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
    if (!canUseRealData) {
      initializeSimulatedCandles();
    }
  };

  if (displayCandles.length === 0) {
    return (
      <div className="w-full h-full bg-card rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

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
  const displayPrice = currentCandle?.close || currentPrice;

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

        {/* Data Source Indicator */}
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium ${
          isForex
            ? 'bg-blue-500/20 text-blue-400'
            : isRealData && canUseRealData
              ? 'bg-success/20 text-success'
              : 'bg-warning/20 text-warning'
        }`}>
          {isForex ? (
            <>
              <Radio className="w-3 h-3" />
              <span className="hidden sm:inline">Forex API</span>
              <span className="sm:hidden">FX</span>
            </>
          ) : isRealData && canUseRealData ? (
            <>
              <Wifi className="w-3 h-3" />
              <span className="hidden sm:inline">Binance Live</span>
              <span className="sm:hidden">Live</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3 h-3" />
              <span className="hidden sm:inline">Simulated</span>
              <span className="sm:hidden">Sim</span>
            </>
          )}
        </div>

        {/* Zoom Controls - Slider Style */}
        <div className="flex items-center gap-2">
          {/* Zoom Out Button */}
          <button
            onClick={handleZoomOut}
            disabled={visibleCandleCount >= 60}
            className="w-7 h-7 rounded-full bg-secondary/80 hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center text-foreground font-bold text-lg"
            title="Zoom Out"
          >
            −
          </button>
          
          {/* Zoom Slider */}
          <div className="relative w-24 sm:w-32">
            <input
              type="range"
              min="10"
              max="60"
              step="5"
              value={60 - visibleCandleCount + 10}
              onChange={(e) => setVisibleCandleCount(60 - parseInt(e.target.value) + 10)}
              className="w-full h-2 bg-secondary/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-0"
            />
          </div>
          
          {/* Zoom In Button */}
          <button
            onClick={handleZoomIn}
            disabled={visibleCandleCount <= 10}
            className="w-7 h-7 rounded-full bg-secondary/80 hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center text-foreground font-bold text-lg"
            title="Zoom In"
          >
            +
          </button>

          <div className="w-px h-6 bg-border/50 mx-1" />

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

      {/* Chart Area */}
      <div className="flex-1 p-2 sm:p-4 relative">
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
        
        {/* WIN/LOSS/REFUND Result Animation Overlay */}
        {recentResults.map((result) => (
          <div
            key={result.id}
            className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
          >
            <div 
              className={`
                px-10 py-8 rounded-3xl shadow-2xl animate-result-in
                ${result.status === 'won' 
                  ? 'bg-gradient-to-br from-green-500 via-green-600 to-emerald-700' 
                  : result.status === 'refund'
                    ? 'bg-gradient-to-br from-yellow-500 via-amber-500 to-orange-600'
                    : 'bg-gradient-to-br from-red-500 via-red-600 to-rose-700'
                }
              `}
              style={{
                boxShadow: result.status === 'won' 
                  ? '0 0 60px rgba(34, 197, 94, 0.6), 0 0 100px rgba(34, 197, 94, 0.3)' 
                  : result.status === 'refund'
                    ? '0 0 60px rgba(245, 158, 11, 0.6), 0 0 100px rgba(245, 158, 11, 0.3)'
                    : '0 0 60px rgba(239, 68, 68, 0.6), 0 0 100px rgba(239, 68, 68, 0.3)',
              }}
            >
              <div className="text-center">
                {/* Icon */}
                <div className={`mx-auto mb-3 w-16 h-16 rounded-full flex items-center justify-center ${
                  result.status === 'won' ? 'bg-green-400/30' : result.status === 'refund' ? 'bg-yellow-400/30' : 'bg-red-400/30'
                }`}>
                  {result.status === 'won' ? (
                    <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : result.status === 'refund' ? (
                    <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  ) : (
                    <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
                
                {/* Status Text */}
                <div className="text-white text-4xl font-extrabold mb-2 tracking-wide">
                  {result.status === 'won' ? 'WIN!' : result.status === 'refund' ? 'REFUND' : 'LOSS'}
                </div>
                
                {/* Amount */}
                <div className={`text-3xl font-mono font-bold ${
                  result.status === 'won' ? 'text-green-100' : result.status === 'refund' ? 'text-yellow-100' : 'text-red-100'
                }`}>
                  {result.status === 'won' ? '+' : result.status === 'refund' ? '+' : '-'}${result.status === 'refund' ? result.amount.toFixed(2) : Math.abs(result.profit).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        ))}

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

            {/* Trade Entry Markers */}
            {openTrades.length > 0 && openTrades.map((trade) => {
              // Calculate Y position at actual entry price (not clamped)
              const entryY = priceToY(trade.entry_price);
              const isCall = trade.direction === 'call';
              const tradeColor = isCall ? '#22c55e' : '#ef4444'; // Direct colors for SVG
              const bgColor = isCall ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)';
              
              // Calculate remaining time
              const createdAt = new Date(trade.created_at).getTime();
              const expiryAt = createdAt + trade.expiry_time * 1000;
              const remainingMs = Math.max(0, expiryAt - currentTime);
              const remainingSeconds = Math.ceil(remainingMs / 1000);
              const minutes = Math.floor(remainingSeconds / 60);
              const seconds = remainingSeconds % 60;
              const timeDisplay = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
              
              // Calculate current P/L based on price movement
              const priceDiff = displayPrice - trade.entry_price;
              const isWinning = isCall ? priceDiff > 0 : priceDiff < 0;
              const potentialProfit = isWinning ? trade.amount * 0.9 : -trade.amount; // 90% payout
              const plDisplay = potentialProfit >= 0 ? `+${potentialProfit.toFixed(2)}` : potentialProfit.toFixed(2);
              
              // Position the entry marker at right side of chart near current candle
              const markerX = chartWidth - 180;
              const resultBoxX = markerX - 120;
              
              // Clamp only the timer badge when entry is too close to edges
              const clampedTimerY = Math.max(15, Math.min(chartHeight - 15, entryY));
              
              // Clamp result box to stay fully visible (box height is 90px, so ±45 from center)
              const clampedResultY = Math.max(50, Math.min(chartHeight - 50, entryY));
              
              return (
                <g key={trade.id}>
                  {/* Horizontal Entry Price Line */}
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
                  
                  {/* Vertical Line at entry point */}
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
                  
                  {/* Pulsing Ring Animation at actual entry price */}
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
                  
                  {/* Second Pulsing Ring (offset) */}
                  <circle
                    cx={markerX + 20}
                    cy={entryY}
                    r="14"
                    fill="none"
                    stroke={tradeColor}
                    strokeWidth="2"
                    opacity="0.5"
                  >
                    <animate
                      attributeName="r"
                      values="14;24;14"
                      dur="1.5s"
                      begin="0.5s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.5;0;0.5"
                      dur="1.5s"
                      begin="0.5s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  
                  {/* Arrow Circle Indicator at actual entry price */}
                  <circle
                    cx={markerX + 20}
                    cy={entryY}
                    r="14"
                    fill={tradeColor}
                    stroke="white"
                    strokeWidth="2"
                  />
                  
                  {/* Arrow Icon (Up or Down) at actual entry price */}
                  <path
                    d={isCall 
                      ? `M${markerX + 20},${entryY - 6} L${markerX + 14},${entryY + 4} L${markerX + 26},${entryY + 4} Z`
                      : `M${markerX + 20},${entryY + 6} L${markerX + 14},${entryY - 4} L${markerX + 26},${entryY - 4} Z`
                    }
                    fill="white"
                  />
                  
                  {/* Countdown Timer Badge - clamped position for visibility */}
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
                  
                  {/* Entry Price Label */}
                  <rect
                    x={0}
                    y={entryY - 12}
                    width="75"
                    height="24"
                    fill={tradeColor}
                    rx="4"
                  />
                  <text
                    x={37}
                    y={entryY + 5}
                    textAnchor="middle"
                    fontSize="11"
                    fill="white"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {trade.entry_price >= 1000 ? trade.entry_price.toFixed(2) : trade.entry_price.toFixed(4)}
                  </text>
                  
                  {/* RESULT (P/L) Box - positioned near the arrow */}
                  <g>
                    {/* Result Box Background */}
                    <rect
                      x={resultBoxX}
                      y={clampedResultY - 45}
                      width="110"
                      height="90"
                      fill={bgColor}
                      rx="6"
                    />
                    
                    {/* Pointer/Arrow to marker - points to actual entry price */}
                    <polygon
                      points={`${resultBoxX + 110},${entryY} ${resultBoxX + 100},${clampedResultY - 8} ${resultBoxX + 100},${clampedResultY + 8}`}
                      fill={bgColor}
                    />
                    
                    {/* Direction Badge */}
                    <rect
                      x={resultBoxX + 25}
                      y={clampedResultY - 40}
                      width="60"
                      height="18"
                      fill={isCall ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}
                      rx="9"
                    />
                    <text
                      x={resultBoxX + 55}
                      y={clampedResultY - 27}
                      textAnchor="middle"
                      fontSize="11"
                      fill="white"
                      fontFamily="sans-serif"
                      fontWeight="bold"
                    >
                      {isCall ? '▲ CALL' : '▼ PUT'}
                    </text>
                    
                    {/* Trade Amount Label */}
                    <text
                      x={resultBoxX + 55}
                      y={clampedResultY - 8}
                      textAnchor="middle"
                      fontSize="10"
                      fill="rgba(255,255,255,0.6)"
                      fontFamily="sans-serif"
                    >
                      Amount
                    </text>
                    
                    {/* Trade Amount Value */}
                    <text
                      x={resultBoxX + 55}
                      y={clampedResultY + 7}
                      textAnchor="middle"
                      fontSize="13"
                      fill="white"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      ${trade.amount.toFixed(2)}
                    </text>
                    
                    {/* RESULT (P/L) Label */}
                    <text
                      x={resultBoxX + 55}
                      y={clampedResultY + 24}
                      textAnchor="middle"
                      fontSize="10"
                      fill="rgba(255,255,255,0.6)"
                      fontFamily="sans-serif"
                    >
                      P/L
                    </text>
                    
                    {/* P/L Amount */}
                    <text
                      x={resultBoxX + 55}
                      y={clampedResultY + 40}
                      textAnchor="middle"
                      fontSize="14"
                      fill="white"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {plDisplay} $
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Entry Position Line - Auto shows current entry level */}
            <g>
              {/* Entry Line - Full width dashed line */}
              <line
                x1="0"
                y1={priceToY(displayPrice)}
                x2={chartWidth}
                y2={priceToY(displayPrice)}
                stroke="hsl(var(--primary))"
                strokeWidth="1.5"
                strokeDasharray="6 3"
              />
              
              {/* Entry Marker Left Side */}
              <g>
                {/* Entry Badge Background */}
                <rect
                  x="5"
                  y={priceToY(displayPrice) - 12}
                  width="55"
                  height="24"
                  fill="hsl(var(--primary))"
                  rx="4"
                />
                
                {/* Pulsing dot indicator */}
                <circle
                  cx="18"
                  cy={priceToY(displayPrice)}
                  r="4"
                  fill="white"
                >
                  <animate
                    attributeName="opacity"
                    values="1;0.4;1"
                    dur="1.5s"
                    repeatCount="indefinite"
                  />
                </circle>
                
                {/* ENTRY text */}
                <text
                  x="42"
                  y={priceToY(displayPrice) + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fill="hsl(var(--primary-foreground))"
                  fontWeight="bold"
                >
                  ENTRY
                </text>
              </g>
              
              {/* Current Price Label Right Side */}
              <rect
                x={chartWidth - 80}
                y={priceToY(displayPrice) - 12}
                width="80"
                height="24"
                fill="hsl(var(--primary))"
                rx="4"
              />
              
              {/* Price Arrow Indicator */}
              <polygon
                points={`${chartWidth - 85},${priceToY(displayPrice)} ${chartWidth - 80},${priceToY(displayPrice) - 5} ${chartWidth - 80},${priceToY(displayPrice) + 5}`}
                fill="hsl(var(--primary))"
              />
              
              <text
                x={chartWidth - 40}
                y={priceToY(displayPrice) + 4}
                textAnchor="middle"
                fontSize="12"
                fill="hsl(var(--primary-foreground))"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {displayPrice >= 1000 ? displayPrice.toFixed(2) : displayPrice.toFixed(4)}
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};

export default CandlestickChart;
