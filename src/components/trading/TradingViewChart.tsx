import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  createChart, 
  IChartApi, 
  ISeriesApi,
  CandlestickData,
  Time,
  CrosshairMode,
  ColorType,
  CandlestickSeries,
  HistogramSeries,
} from 'lightweight-charts';
import { RotateCcw, Maximize2, Minimize2, Wifi, Radio, Timer } from 'lucide-react';
import { useCandleEngine, TimeframeValue } from '@/hooks/useCandleEngine';
import { useTrading } from '@/contexts/TradingContext';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import { useIsMobile } from '@/hooks/use-mobile';
import { TradeResultToastContainer, TradeResult } from './TradeResultToast';

interface TradingViewChartProps {
  currentPrice: number;
  symbol?: string;
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ currentPrice, symbol = 'BTC/USDT' }) => {
  const isMobile = useIsMobile();
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeValue>(60);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  
  // Sound effects
  const { playWinSound, playLossSound, playRefundSound } = useTradeSounds();
  
  // Track which trades we've already played sound for
  const playedSoundsRef = useRef<Set<string>>(new Set());
  const shownToastsRef = useRef<Set<string>>(new Set());
  const [recentResults, setRecentResults] = useState<TradeResult[]>([]);
  
  // Get trades from context
  const { trades } = useTrading();
  
  // Use unified candle engine
  const {
    candles,
    currentCandle,
    candleTimeRemaining,
    candleProgress,
    isLoading,
    dataSource,
    resetCandles,
  } = useCandleEngine({
    symbol,
    currentPrice,
    timeframe: selectedTimeframe,
    enabled: true,
  });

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

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: 'rgba(139, 92, 246, 0.1)' },
        horzLines: { color: 'rgba(139, 92, 246, 0.1)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: 'rgba(139, 92, 246, 0.5)',
          width: 1,
          style: 2,
          labelBackgroundColor: '#8b5cf6',
        },
        horzLine: {
          color: 'rgba(139, 92, 246, 0.5)',
          width: 1,
          style: 2,
          labelBackgroundColor: '#8b5cf6',
        },
      },
      rightPriceScale: {
        borderColor: 'rgba(139, 92, 246, 0.2)',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2,
        },
      },
      timeScale: {
        borderColor: 'rgba(139, 92, 246, 0.2)',
        timeVisible: true,
        secondsVisible: selectedTimeframe < 60,
        tickMarkFormatter: (time: Time) => {
          const date = new Date((time as number) * 1000);
          return date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: selectedTimeframe < 60 ? '2-digit' : undefined,
            hour12: false 
          });
        },
      },
      handleScale: {
        mouseWheel: true,
        pinch: true,
        axisPressedMouseMove: true,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
      },
    });

    // Create candlestick series
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    // Create volume series
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#8b5cf6',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'volume',
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.85,
        bottom: 0,
      },
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
    };
  }, [selectedTimeframe]);

  // Update chart data
  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current) return;

    const allCandles = currentCandle ? [...candles, currentCandle] : candles;
    
    if (allCandles.length === 0) return;

    // Convert candles to TradingView format
    const candleData: CandlestickData[] = allCandles.map(candle => ({
      time: Math.floor(candle.time / 1000) as Time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));

    // Volume data
    const volumeData = allCandles.map(candle => ({
      time: Math.floor(candle.time / 1000) as Time,
      value: candle.volume || Math.random() * 1000,
      color: candle.close >= candle.open ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)',
    }));

    candleSeriesRef.current.setData(candleData);
    volumeSeriesRef.current.setData(volumeData);

    // Scroll to the latest candle
    if (chartRef.current) {
      chartRef.current.timeScale().scrollToRealTime();
    }
  }, [candles, currentCandle]);

  // Update current time
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Play sounds for completed trades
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
        
        if (trade.status === 'won') {
          playWinSound();
        } else if (trade.status === 'refund') {
          playRefundSound();
        } else {
          playLossSound();
        }
        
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

  // Handle reset
  const handleReset = useCallback(() => {
    resetCandles();
    if (chartRef.current) {
      chartRef.current.timeScale().resetTimeScale();
    }
  }, [resetCandles]);

  if (isLoading) {
    return (
      <div className="w-full h-full bg-card rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full h-full bg-card rounded-lg flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 sm:p-3 bg-card/80 border-b border-border/50 flex-wrap gap-2">
        {/* Timeframe Selector */}
        <div className="flex items-center gap-1.5 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary/50">
            {timeframes.map((tf) => (
              <button
                key={tf.value}
                onClick={() => setSelectedTimeframe(tf.value)}
                className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded text-xs sm:text-sm font-medium transition-all ${
                  selectedTimeframe === tf.value
                    ? 'bg-primary text-primary-foreground shadow-md'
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
            <Timer className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${getCountdownColor(candleTimeRemaining, selectedTimeframe)} ${
              candleTimeRemaining <= 5 ? 'animate-pulse' : ''
            }`} />
            <span className={`text-sm sm:text-base font-mono font-bold tabular-nums ${getCountdownColor(candleTimeRemaining, selectedTimeframe)}`}>
              {formatCountdown(candleTimeRemaining)}
            </span>
            <div className="w-12 sm:w-16 h-2 bg-secondary/50 rounded-full overflow-hidden">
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

        {/* Data Source & Controls */}
        <div className="flex items-center gap-2">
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

          <button
            onClick={handleReset}
            className="p-1.5 sm:p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 sm:p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Chart Container */}
      <div ref={chartContainerRef} className="flex-1 min-h-0" />

      {/* Trade Result Toasts */}
      <TradeResultToastContainer 
        results={recentResults} 
        onDismiss={handleDismissResult}
      />
    </div>
  );
};

export default TradingViewChart;
