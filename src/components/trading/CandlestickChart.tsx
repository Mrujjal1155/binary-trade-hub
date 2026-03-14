import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Maximize2, Minimize2, Wifi, Radio, Timer, X, Pencil, CandlestickChart as CandlestickIcon, TrendingUp, AreaChart, BarChart, History, Check, Settings, Activity } from 'lucide-react';
import MobileChartMenu from './MobileChartMenu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useServerCandles, TimeframeValue, Candle } from '@/hooks/useServerCandles';
import { useTrading, Trade } from '@/contexts/TradingContext';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import { getServerTime } from '@/hooks/useServerTimeSync';
import { useChartIndicators } from '@/hooks/useChartIndicators';
import { useChartDrawings } from '@/hooks/useChartDrawings';
import { useChartSettings } from '@/hooks/useChartSettings';
import ChartDrawingTools from './ChartDrawingTools';
import DrawingStyleEditor from './DrawingStyleEditor';
import IndicatorSettingsDialog from './IndicatorSettingsDialog';
import type { IndicatorConfig } from './IndicatorSettingsDialog';
import BackToLiveButton from './BackToLiveButton';
import ChartSettingsPanel from './ChartSettingsPanel';
import { RSIPanel, MACDPanel, WilliamsRPanel, MomentumPanel, StochasticPanel, ATRPanel, CCIPanel, ADXPanel, OBVPanel } from './IndicatorPanel';
import type { VisibleLogicalRange } from './LWChartCore';
import { TradeResultToastContainer, TradeResult } from './TradeResultToast';
import TradeHistoryPopup from './TradeHistoryPopup';
import LWChartCore from './LWChartCore';
import { useIsMobile } from '@/hooks/use-mobile';

interface ExternalTrade {
  id: string;
  market_symbol: string;
  amount: number;
  direction: 'call' | 'put';
  entry_price: number;
  exit_price?: number;
  expiry_time: number;
  status: string;
  profit?: number;
  created_at: string;
  closed_at?: string;
}

interface CandlestickChartProps {
  currentPrice: number;
  symbol?: string;
  externalTrades?: ExternalTrade[];
}

const CandlestickChart: React.FC<CandlestickChartProps> = ({
  currentPrice,
  symbol = 'BTC/USDT',
  externalTrades
}) => {
  const isMobile = useIsMobile();
  const [selectedTimeframe, setSelectedTimeframe] = useState<TimeframeValue>(60);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [priceFlash, setPriceFlash] = useState<'up' | 'down' | null>(null);
  const [showIndicatorsMenu, setShowIndicatorsMenu] = useState(false);
  const [enabledIndicators, setEnabledIndicators] = useState<string[]>([]);
  const [showDrawingTools, setShowDrawingTools] = useState(false);
  const [chartType, setChartType] = useState<'candles' | 'line' | 'area' | 'heikenAshi'>('candles');
  const [tradesPopupOpen, setTradesPopupOpen] = useState(false);
  const [settingsPanelOpen, setSettingsPanelOpen] = useState(false);
  const [isAtLive, setIsAtLive] = useState(true);
  const [visibleRange, setVisibleRange] = useState<VisibleLogicalRange | null>(null);
  const [indicatorSettingsOpen, setIndicatorSettingsOpen] = useState(false);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string | null>(null);
  const [indicatorConfigs, setIndicatorConfigs] = useState<Record<string, IndicatorConfig>>({});
  const [magnetEnabled, setMagnetEnabled] = useState(false);

  // Drawing tools hook - persisted per symbol/timeframe
  const {
    drawings,
    activeTool,
    activeDrawing,
    selectedDrawingId,
    drawingColor,
    setActiveTool,
    setDrawingColor,
    handleDrawingStart,
    handleDrawingMove,
    handleDrawingEnd,
    selectDrawing,
    deleteDrawing,
    updateDrawing,
    moveDrawing,
    resizeDrawingPoint,
    clearAllDrawings,
    undo: undoDrawing,
    redo: redoDrawing,
    canUndo,
    canRedo
  } = useChartDrawings(symbol, selectedTimeframe);

  // Chart settings
  const {
    settings: chartSettings,
    setBullishColor,
    setBearishColor,
    setTimezone,
    setShowGrid,
    setShowPriceScale,
    setShowTimeScale,
    setSmoothAnimations,
    setCandleSpacing,
    setCandleThickness,
    resetToDefaults: resetChartSettings,
    formatTimeInTimezone
  } = useChartSettings();

  // Get open trades for this market
  const { trades, selectedMarket, getOpenTrades } = useTrading();
  const regularOpenTrades = getOpenTrades();
  const allOpenTrades = externalTrades && externalTrades.length > 0
    ? externalTrades.filter(t => t.status === 'open')
    : regularOpenTrades;

  // Sound effects
  const { playWinSound, playLossSound, playRefundSound } = useTradeSounds();
  const playedSoundsRef = useRef<Set<string>>(new Set());
  const shownToastsRef = useRef<Set<string>>(new Set());
  const [recentResults, setRecentResults] = useState<TradeResult[]>([]);

  const isMarketActive = selectedMarket?.is_active !== false;

  // Use server-authoritative candle engine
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
    resetCandles,
    loadMoreCandles,
    cancelLoadMore,
    isLoadingMore,
    hasMoreCandles
  } = useServerCandles({
    symbol,
    currentPrice,
    timeframe: selectedTimeframe,
    enabled: isMarketActive
  });

  // Update current time every second for trade countdown
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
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
    if (externalTrades && externalTrades.length > 0) {
      return externalTrades.filter(trade => trade.status === 'open' && trade.market_symbol === symbol);
    }
    return trades.filter(trade => trade.status === 'open' && trade.market_symbol === symbol);
  }, [trades, symbol, externalTrades]);

  // Play sounds and show popup for completed trades
  const tradesToWatch = externalTrades && externalTrades.length > 0 ? externalTrades : trades;
  useEffect(() => {
    const completedTrades = tradesToWatch.filter(trade =>
      trade.market_symbol === symbol && trade.status !== 'open' && trade.closed_at
    );
    completedTrades.forEach(trade => {
      const closedTime = new Date(trade.closed_at!).getTime();
      const timeSinceClosed = getServerTime() - closedTime;
      if (timeSinceClosed < 5000 && !playedSoundsRef.current.has(trade.id)) {
        playedSoundsRef.current.add(trade.id);
        if (trade.status === 'won') playWinSound();
        else if (trade.status === 'refund') playRefundSound();
        else playLossSound();

        if (!shownToastsRef.current.has(trade.id)) {
          shownToastsRef.current.add(trade.id);
          const result: TradeResult = {
            id: trade.id,
            status: trade.status as 'won' | 'lost' | 'refund',
            profit: trade.profit || 0,
            amount: trade.amount,
            marketSymbol: trade.market_symbol,
            expiryTime: trade.expiry_time,
            timestamp: Date.now()
          };
          setRecentResults(prev => [...prev, result]);
        }
        setTimeout(() => playedSoundsRef.current.delete(trade.id), 10000);
      }
    });
  }, [tradesToWatch, symbol, playWinSound, playLossSound, playRefundSound]);

  const handleDismissResult = useCallback((id: string) => {
    setRecentResults(prev => prev.filter(r => r.id !== id));
  }, []);

  const timeframes: { label: string; value: TimeframeValue }[] = [
    { label: '5s', value: 5 },
    { label: '10s', value: 10 },
    { label: '30s', value: 30 },
    { label: '1m', value: 60 },
    { label: '5m', value: 300 },
    { label: '15m', value: 900 },
    { label: '1h', value: 3600 },
  ];

  const formatCountdown = (seconds: number) => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `00:${seconds.toString().padStart(2, '0')}`;
  };

  const getCountdownColor = (seconds: number, total: number) => {
    const ratio = seconds / total;
    if (ratio <= 0.2) return 'text-destructive';
    if (ratio <= 0.4) return 'text-warning';
    return 'text-foreground';
  };

  // All candles including current for indicator calculation (optimized merge)
  const allCandles = useMemo(() => {
    if (!currentCandle) return candles;
    const last = candles.length > 0 ? candles[candles.length - 1] : null;
    if (last && Math.floor(last.time / 1000) === Math.floor(currentCandle.time / 1000)) {
      // Replace last - avoid full spread copy
      const result = candles.slice(0, -1);
      result.push(currentCandle);
      return result;
    }
    const result = candles.slice();
    result.push(currentCandle);
    return result;
  }, [candles, currentCandle]);

  // Calculate indicators on all candles
  const indicators = useChartIndicators(allCandles, enabledIndicators);

  // Timestamps array for sub-panel charts (ms)
  const timestamps = useMemo(() => allCandles.map(c => c.time), [allCandles]);

  // Toggle indicator
  const toggleIndicator = (indicator: string) => {
    setEnabledIndicators(prev =>
      prev.includes(indicator) ? prev.filter(i => i !== indicator) : [...prev, indicator]
    );
  };

  const availableIndicators = [
    { id: 'ma', name: 'MA (20)', description: 'Moving Average', color: '#fbbf24' },
    { id: 'ema', name: 'EMA (12)', description: 'Exponential MA', color: '#8b5cf6' },
    { id: 'bollinger', name: 'Bollinger', description: 'Bollinger Bands', color: '#06b6d4' },
    { id: 'ichimoku', name: 'Ichimoku', description: 'Ichimoku Cloud', color: '#e11d48' },
    { id: 'psar', name: 'PSAR', description: 'Parabolic SAR', color: '#f97316' },
    { id: 'rsi', name: 'RSI (14)', description: 'Relative Strength Index', color: '#a855f7', panel: true },
    { id: 'macd', name: 'MACD', description: 'MACD (12, 26, 9)', color: '#06b6d4', panel: true },
    { id: 'stochastic', name: 'Stochastic', description: 'Stochastic (14, 3)', color: '#3b82f6', panel: true },
    { id: 'williams', name: 'Williams %R', description: 'Williams %R (14)', color: '#f59e0b', panel: true },
    { id: 'momentum', name: 'Momentum', description: 'Momentum (10)', color: '#10b981', panel: true },
    { id: 'atr', name: 'ATR (14)', description: 'Average True Range', color: '#f59e0b', panel: true },
    { id: 'cci', name: 'CCI (20)', description: 'Commodity Channel Index', color: '#ec4899', panel: true },
    { id: 'adx', name: 'ADX (14)', description: 'Average Directional Index', color: '#8b5cf6', panel: true },
    { id: 'obv', name: 'OBV', description: 'On Balance Volume', color: '#14b8a6', panel: true },
  ];

  const hasRSI = enabledIndicators.includes('rsi');
  const hasMACD = enabledIndicators.includes('macd');
  const hasWilliams = enabledIndicators.includes('williams');
  const hasMomentum = enabledIndicators.includes('momentum');
  const hasStochastic = enabledIndicators.includes('stochastic');
  const hasATR = enabledIndicators.includes('atr');
  const hasCCI = enabledIndicators.includes('cci');
  const hasADX = enabledIndicators.includes('adx');
  const hasOBV = enabledIndicators.includes('obv');
  const goToLive = useCallback(() => setIsAtLive(true), []);

  const handleReset = useCallback(() => {
    setIsAtLive(true);
    setEnabledIndicators([]);
  }, []);

  const handleLiveStatusChange = useCallback((live: boolean) => {
    setIsAtLive(live);
  }, []);

  const handleVisibleRangeChange = useCallback((range: VisibleLogicalRange | null) => {
    setVisibleRange(range);
  }, []);

  const handleScrollToEdge = useCallback(() => {
    if (!isLoadingMore && hasMoreCandles) {
      loadMoreCandles();
    }
  }, [isLoadingMore, hasMoreCandles, loadMoreCandles]);

  // Indicator data for overlay (MA, EMA, Bollinger only — panel indicators are separate)
  const overlayIndicators = useMemo(() => ({
    ma: indicators.ma,
    ema: indicators.ema,
    bollinger: indicators.bollinger,
    ichimoku: indicators.ichimoku,
    psar: indicators.psar,
  }), [indicators.ma, indicators.ema, indicators.bollinger, indicators.ichimoku, indicators.psar]);

  // (SVG sub-panel dimensions removed — panels now use lightweight-charts)
  const displayPrice = currentCandle?.close || currentPrice;

  if (isLoading || allCandles.length === 0) {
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
    <div className={`w-full h-full bg-card rounded-lg flex flex-col select-none ${isFullscreen ? 'fixed inset-0 z-50' : 'relative'}`}>
      {/* Market Closed Overlay */}
      {!isMarketActive && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/70 backdrop-blur-sm rounded-lg">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-3">
              <X className="w-8 h-8 text-destructive" />
            </div>
            <p className="text-xl font-bold text-destructive">CLOSED</p>
            <p className="text-sm text-muted-foreground mt-1">This market is currently unavailable</p>
          </div>
        </div>
      )}

      {/* Mobile Floating Menu */}
      {isMobile && (
        <MobileChartMenu
          timeframes={timeframes}
          selectedTimeframe={selectedTimeframe}
          onTimeframeChange={setSelectedTimeframe}
          availableIndicators={availableIndicators}
          enabledIndicators={enabledIndicators}
          onIndicatorToggle={toggleIndicator}
          showDrawingTools={showDrawingTools}
          onDrawingToolsToggle={() => setShowDrawingTools(!showDrawingTools)}
          drawingsCount={drawings.length}
          openTradesCount={allOpenTrades.length}
          onTradesClick={() => setTradesPopupOpen(true)}
          onSettingsClick={() => setSettingsPanelOpen(true)}
          onReset={handleReset}
          chartType={chartType}
          onChartTypeChange={setChartType}
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          drawingColor={drawingColor}
          setDrawingColor={setDrawingColor}
           onUndoDrawing={undoDrawing}
           onRedoDrawing={redoDrawing}
           onClearAllDrawings={clearAllDrawings}
           canUndo={canUndo}
           canRedo={canRedo}
        />
      )}

      {/* Desktop Toolbar */}
      {!isMobile && (
        <div className="flex items-center justify-between p-2 bg-card/80 border-b border-border/50 flex-wrap gap-2">
          {/* Timeframe Selector with Countdown */}
          <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
            {/* Timeframe Selector */}
            <div className="flex items-center gap-0.5 p-0.5 sm:p-1 rounded-lg bg-secondary/50">
              {timeframes.map(tf => (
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

            {/* Chart Type Selector */}
            <div className="flex items-center gap-0.5 p-0.5 sm:p-1 rounded-lg bg-secondary/50">
              <button onClick={() => setChartType('candles')} className={`p-1.5 rounded transition-all ${chartType === 'candles' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`} title="Candlestick Chart">
                <CandlestickIcon className="w-4 h-4" />
              </button>
              <button onClick={() => setChartType('heikenAshi')} className={`p-1.5 rounded transition-all ${chartType === 'heikenAshi' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`} title="Heiken Ashi">
                <BarChart className="w-4 h-4" />
              </button>
              <button onClick={() => setChartType('line')} className={`p-1.5 rounded transition-all ${chartType === 'line' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`} title="Line Chart">
                <TrendingUp className="w-4 h-4" />
              </button>
              <button onClick={() => setChartType('area')} className={`p-1.5 rounded transition-all ${chartType === 'area' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`} title="Area Chart">
                <AreaChart className="w-4 h-4" />
              </button>
            </div>

            {/* Countdown Timer */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all duration-300 ${
              candleTimeRemaining <= selectedTimeframe * 0.2 ? 'bg-destructive/20 border-destructive/50' :
              candleTimeRemaining <= selectedTimeframe * 0.4 ? 'bg-warning/20 border-warning/50' :
              'bg-accent/30 border-accent/50'
            }`}>
              <Timer className={`w-3.5 h-3.5 ${getCountdownColor(candleTimeRemaining, selectedTimeframe)} ${candleTimeRemaining <= 5 ? 'animate-pulse' : ''}`} />
              <span className={`text-sm font-mono font-bold tabular-nums ${getCountdownColor(candleTimeRemaining, selectedTimeframe)}`}>
                {formatCountdown(candleTimeRemaining)}
              </span>
              <div className="w-16 h-2 bg-secondary/50 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ease-linear rounded-full ${
                    candleTimeRemaining <= selectedTimeframe * 0.2 ? 'bg-destructive' :
                    candleTimeRemaining <= selectedTimeframe * 0.4 ? 'bg-warning' : 'bg-primary'
                  }`}
                  style={{ width: `${100 - candleProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Data Source Indicator */}
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium ${
            dataSource === 'otc' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
            dataSource === 'forex' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
            dataSource === 'binance' ? 'bg-success/20 text-success border border-success/30' :
            'bg-warning/20 text-warning border border-warning/30'
          }`}>
            {dataSource === 'otc' ? <><Radio className="w-3 h-3 animate-pulse" /><span>OTC · 24/7</span></> :
             dataSource === 'forex' ? <><Radio className="w-3 h-3 animate-pulse" /><span>Forex Live</span></> :
             dataSource === 'binance' ? <><Wifi className="w-3 h-3" /><span>Binance Live</span></> :
             <><Radio className="w-3 h-3 animate-pulse" /><span>Simulated</span></>}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Indicators Button */}
            <Popover open={showIndicatorsMenu} onOpenChange={setShowIndicatorsMenu}>
              <PopoverTrigger asChild>
                <button className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${enabledIndicators.length > 0 ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-secondary/50 hover:bg-secondary'}`} title="Indicators">
                  <Activity className="w-4 h-4" />
                  {enabledIndicators.length > 0 && <span className="text-xs font-bold">{enabledIndicators.length}</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-52 p-0 bg-card border-border z-[9999]" align="end" side="bottom" sideOffset={6}>
                <div className="px-3 py-2 border-b border-border flex items-center justify-between">
                  <span className="text-sm font-medium">Indicators</span>
                  <button onClick={() => setShowIndicatorsMenu(false)} className="p-1 hover:bg-secondary rounded"><X className="w-3 h-3" /></button>
                </div>
                {availableIndicators.map(ind => (
                  <button key={ind.id} onClick={() => toggleIndicator(ind.id)} className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-secondary/50 transition-colors ${enabledIndicators.includes(ind.id) ? 'bg-secondary/30' : ''}`}>
                    <div className="w-3 h-3 rounded-full border-2" style={{ borderColor: ind.color, backgroundColor: enabledIndicators.includes(ind.id) ? ind.color : 'transparent' }} />
                    <div>
                      <div className="text-sm font-medium">{ind.name}</div>
                      <div className="text-xs text-muted-foreground">{ind.description}</div>
                    </div>
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            {/* Trades Button */}
            <button onClick={() => setTradesPopupOpen(true)} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors relative" title="Trades">
              <History className="w-4 h-4" />
              {allOpenTrades.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-success text-success-foreground text-[9px] font-bold flex items-center justify-center animate-pulse">
                  {allOpenTrades.length}
                </span>
              )}
            </button>

            {/* Drawing Tools Button */}
            <button onClick={() => setShowDrawingTools(!showDrawingTools)} className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 ${showDrawingTools || drawings.length > 0 ? 'bg-warning/20 text-warning border border-warning/30' : 'bg-secondary/50 hover:bg-secondary'}`} title="Drawing Tools">
              <Pencil className="w-4 h-4" />
              {drawings.length > 0 && <span className="text-xs font-bold">{drawings.length}</span>}
            </button>

            {/* Settings Button */}
            <button onClick={() => setSettingsPanelOpen(true)} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors" title="Chart Settings">
              <Settings className="w-4 h-4" />
            </button>

            <button onClick={handleReset} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors" title="Reset">
              <RotateCcw className="w-4 h-4" />
            </button>

            <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Chart Settings Panel */}
      <ChartSettingsPanel
        settings={chartSettings}
        onBullishColorChange={setBullishColor}
        onBearishColorChange={setBearishColor}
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
      />

      {/* Indicator Settings Dialog */}
      <IndicatorSettingsDialog
        open={indicatorSettingsOpen}
        onOpenChange={setIndicatorSettingsOpen}
        selectedIndicatorId={selectedIndicatorId}
        enabledIndicators={enabledIndicators}
        onConfigChange={setIndicatorConfigs}
        onToggleIndicator={toggleIndicator}
        onApplyPreset={(preset) => {
          setEnabledIndicators(preset.indicators.map(i => i.id));
        }}
      />

      {/* Drawing Style Editor for selected drawing */}
      {selectedDrawingId && drawings.find(d => d.id === selectedDrawingId) && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30">
          <DrawingStyleEditor
            drawing={drawings.find(d => d.id === selectedDrawingId)!}
            onUpdate={updateDrawing}
            onDelete={deleteDrawing}
            onClose={() => selectDrawing(null)}
          />
        </div>
      )}

      {/* Trade History Popup */}
      <TradeHistoryPopup externalOpen={tradesPopupOpen} onExternalOpenChange={setTradesPopupOpen} hideButton={true} />

      {/* Drawing Tools Panel */}
      {showDrawingTools && (
        <div className="px-2 py-1.5 border-b border-border/50 overflow-x-auto">
          <ChartDrawingTools
            activeTool={activeTool}
            setActiveTool={setActiveTool}
            drawingColor={drawingColor}
            setDrawingColor={setDrawingColor}
            onUndo={undoDrawing}
            onRedo={redoDrawing}
            onClearAll={clearAllDrawings}
            hasDrawings={drawings.length > 0}
            canUndo={canUndo}
            canRedo={canRedo}
            magnetEnabled={magnetEnabled}
            onToggleMagnet={() => setMagnetEnabled(v => !v)}
          />
        </div>
      )}

      {/* Active Indicators Legend */}
      {enabledIndicators.length > 0 && (
        <div className={`px-2 py-1 border-b border-border/50 flex items-center gap-2 ${isMobile ? 'overflow-x-auto scrollbar-hide pl-14' : 'flex-wrap'}`}>
          {availableIndicators.filter(i => enabledIndicators.includes(i.id)).map(ind => (
            <div key={ind.id} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs flex-shrink-0" style={{ backgroundColor: `${ind.color}20`, color: ind.color }}>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ind.color }} />
              <span>{ind.name}</span>
              <button onClick={() => { setSelectedIndicatorId(ind.id); setIndicatorSettingsOpen(true); }} className="ml-0.5 hover:opacity-70" title="Settings"><Settings className="w-3 h-3" /></button>
              <button onClick={() => toggleIndicator(ind.id)} className="ml-0.5 hover:opacity-70" title="Remove"><X className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      )}

      {/* ===== MAIN CHART AREA (lightweight-charts) ===== */}
      <div className="flex-1 relative overflow-hidden">
        {/* Mobile Countdown Timer Overlay */}
        {isMobile && (
          <div className="absolute top-2 right-16 z-20">
            <div className={`flex items-center gap-1 px-2 py-1 rounded-lg border transition-all duration-300 ${
              candleTimeRemaining <= selectedTimeframe * 0.2 ? 'bg-destructive/20 border-destructive/50' :
              candleTimeRemaining <= selectedTimeframe * 0.4 ? 'bg-warning/20 border-warning/50' :
              'bg-card/80 backdrop-blur-sm border-border/50'
            }`}>
              <Timer className={`w-3 h-3 ${getCountdownColor(candleTimeRemaining, selectedTimeframe)} ${candleTimeRemaining <= 5 ? 'animate-pulse' : ''}`} />
              <span className={`text-[10px] font-mono font-bold tabular-nums ${getCountdownColor(candleTimeRemaining, selectedTimeframe)}`}>
                {formatCountdown(candleTimeRemaining)}
              </span>
            </div>
          </div>
        )}

        {/* Back to Live Button */}
        <BackToLiveButton visible={!isAtLive} onClick={goToLive} isLive={isAtLive} />

        {/* Loading more candles indicator */}
        {isLoadingMore && (
          <div className="absolute top-2 left-2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/90 backdrop-blur-sm border border-border/50 text-xs text-muted-foreground shadow-sm">
            <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary rounded-full animate-[shimmer_1.2s_ease-in-out_infinite]" style={{ width: '60%' }} />
            </div>
            <span>Loading history…</span>
            <button
              onClick={cancelLoadMore}
              className="ml-1 px-1.5 py-0.5 rounded text-[10px] bg-muted hover:bg-muted-foreground/20 text-muted-foreground transition-colors"
            >
              ✕
            </button>
          </div>
        )}

        {/* Info overlay - desktop only */}
        {!isMobile && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded bg-secondary/70 text-muted-foreground text-[10px] font-medium z-10">
            {allCandles.length} candles • {symbol} • {timeframes.find(t => t.value === selectedTimeframe)?.label}
          </div>
        )}

        {/* Data Source Indicator - Mobile */}
        {isMobile && (
          <div className={`absolute bottom-2 left-2 z-10 flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium ${
            dataSource === 'otc' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
            dataSource === 'forex' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
            dataSource === 'binance' ? 'bg-success/20 text-success border border-success/30' :
            'bg-warning/20 text-warning border border-warning/30'
          }`}>
            {dataSource === 'otc' ? <><Radio className="w-2.5 h-2.5 animate-pulse" /><span>OTC</span></> :
             dataSource === 'forex' ? <><Radio className="w-2.5 h-2.5 animate-pulse" /><span>Forex</span></> :
             dataSource === 'binance' ? <><Wifi className="w-2.5 h-2.5" /><span>Binance</span></> :
             <><Radio className="w-2.5 h-2.5 animate-pulse" /><span>Sim</span></>}
          </div>
        )}

        {/* Logo overlay to cover TradingView watermark */}
        <div className="absolute bottom-[30px] sm:bottom-[34px] left-[10px] z-20 pointer-events-none">
          <div className="bg-card px-2 py-1.5 rounded flex items-center gap-1.5">
            <img src="/logo.png" alt="" className="w-5 h-5 sm:w-7 sm:h-7 object-contain" />
            <span className="text-[10px] sm:text-sm font-bold text-muted-foreground/80 tracking-wide">Bitoria Option</span>
          </div>
        </div>

        {/* lightweight-charts Canvas */}
        <LWChartCore
          candles={candles}
          currentCandle={currentCandle}
          chartType={chartType}
          bullishColor={chartSettings.candleColors.bullish}
          bearishColor={chartSettings.candleColors.bearish}
          showGrid={chartSettings.behavior.showGrid}
          showPriceScale={chartSettings.behavior.showPriceScale}
          showTimeScale={chartSettings.behavior.showTimeScale}
          indicators={overlayIndicators}
          openTrades={openTrades}
          isAtLive={isAtLive}
          onScrollToEdge={handleScrollToEdge}
          onLiveStatusChange={handleLiveStatusChange}
          onVisibleRangeChange={handleVisibleRangeChange}
          profitPercentage={selectedMarket?.profit_percentage || 80}
          drawings={drawings}
          activeDrawing={activeDrawing}
          selectedDrawingId={selectedDrawingId}
          activeTool={activeTool}
          magnetEnabled={magnetEnabled}
          onDrawingStart={handleDrawingStart}
          onDrawingMove={handleDrawingMove}
          onDrawingEnd={handleDrawingEnd}
          onSelectDrawing={selectDrawing}
          onMoveDrawing={moveDrawing}
          onResizeDrawingPoint={resizeDrawingPoint}
        />
      </div>

      {/* RSI Sub-Panel */}
      {hasRSI && indicators.rsi && <RSIPanel data={indicators.rsi} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* MACD Sub-Panel */}
      {hasMACD && indicators.macd && <MACDPanel data={indicators.macd} timestamps={timestamps} height={90} visibleRange={visibleRange} />}

      {/* Stochastic Sub-Panel */}
      {hasStochastic && indicators.stochastic && <StochasticPanel data={indicators.stochastic} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* Williams %R Sub-Panel */}
      {hasWilliams && indicators.williams && <WilliamsRPanel data={indicators.williams} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* Momentum Sub-Panel */}
      {hasMomentum && indicators.momentum && <MomentumPanel data={indicators.momentum} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* ATR Sub-Panel */}
      {hasATR && indicators.atr && <ATRPanel data={indicators.atr} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* CCI Sub-Panel */}
      {hasCCI && indicators.cci && <CCIPanel data={indicators.cci} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* ADX Sub-Panel */}
      {hasADX && indicators.adx && <ADXPanel data={indicators.adx} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* OBV Sub-Panel */}
      {hasOBV && indicators.obv && <OBVPanel data={indicators.obv} timestamps={timestamps} height={80} visibleRange={visibleRange} />}

      {/* Trade Result Toast Popup */}
      <TradeResultToastContainer results={recentResults} onDismiss={handleDismissResult} />
    </div>
  );
};

export default React.memo(CandlestickChart);
