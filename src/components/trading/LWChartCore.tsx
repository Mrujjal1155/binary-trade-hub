import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  LineData,
  Time,
  CrosshairMode,
  LineStyle,
  ColorType,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
} from 'lightweight-charts';
import { Candle } from '@/hooks/useServerCandles';
import { Trade } from '@/contexts/TradingContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { Drawing, DrawingTool } from '@/hooks/useChartDrawings';
import { ChartDrawingPrimitive } from './ChartDrawingPrimitive';

interface IndicatorData {
  ma?: number[];
  ema?: number[];
  bollinger?: { upper: number[]; middle: number[]; lower: number[] };
  ichimoku?: { tenkan: number[]; kijun: number[]; senkouA: number[]; senkouB: number[]; chikou: number[] };
  psar?: number[];
}

interface ExternalTrade {
  id: string;
  market_symbol: string;
  amount: number;
  direction: 'call' | 'put';
  entry_price: number;
  status: string;
  created_at: string;
}

export interface VisibleLogicalRange {
  from: number;
  to: number;
}

interface LWChartCoreProps {
  candles: Candle[];
  currentCandle: Candle | null;
  chartType: 'candles' | 'line' | 'area' | 'heikenAshi';
  bullishColor: string;
  bearishColor: string;
  showGrid: boolean;
  showPriceScale: boolean;
  showTimeScale: boolean;
  indicators: IndicatorData;
  openTrades: (Trade | ExternalTrade)[];
  isAtLive: boolean;
  onScrollToEdge?: () => void;
  onLiveStatusChange?: (isLive: boolean) => void;
  onVisibleRangeChange?: (range: VisibleLogicalRange | null) => void;
  profitPercentage?: number;
  // Drawing props
  drawings?: Drawing[];
  activeDrawing?: Drawing | null;
  selectedDrawingId?: string | null;
  activeTool?: DrawingTool;
  magnetEnabled?: boolean;
  onDrawingStart?: (price: number, timeMs: number) => void;
  onDrawingMove?: (price: number, timeMs: number) => void;
  onDrawingEnd?: (price: number, timeMs: number) => void;
  onSelectDrawing?: (id: string | null) => void;
  onMoveDrawing?: (id: string, deltaPrice: number, deltaTimeMs: number) => void;
  onResizeDrawingPoint?: (id: string, pointIndex: number, price: number, timeMs: number) => void;
}

function toChartTime(ms: number): Time {
  return Math.floor(ms / 1000) as Time;
}

function computeHeikenAshi(candles: Candle[]): Candle[] {
  const result: Candle[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    let haOpen: number;
    if (i === 0) {
      haOpen = (c.open + c.close) / 2;
    } else {
      const prev = result[i - 1];
      haOpen = (prev.open + prev.close) / 2;
    }
    result.push({ time: c.time, open: haOpen, high: Math.max(c.high, haOpen, haClose), low: Math.min(c.low, haOpen, haClose), close: haClose });
  }
  return result;
}

const LWChartCore: React.FC<LWChartCoreProps> = ({
  candles, currentCandle, chartType, bullishColor, bearishColor,
  showGrid, showPriceScale, showTimeScale, indicators, openTrades,
  isAtLive, onScrollToEdge, onLiveStatusChange, onVisibleRangeChange,
  drawings, activeDrawing, selectedDrawingId, activeTool, magnetEnabled,
  onDrawingStart, onDrawingMove, onDrawingEnd, onSelectDrawing, onMoveDrawing,
  onResizeDrawingPoint,
}) => {
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const mainSeriesTypeRef = useRef('');
  const maSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const emaSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const bbUpperRef = useRef<ISeriesApi<any> | null>(null);
  const bbMiddleRef = useRef<ISeriesApi<any> | null>(null);
  const bbLowerRef = useRef<ISeriesApi<any> | null>(null);
  const tradeLinesRef = useRef<Map<string, any>>(new Map());
  const prevCountRef = useRef(0);
  const userScrolledRef = useRef(false);
  const drawingPrimitiveRef = useRef<ChartDrawingPrimitive>(new ChartDrawingPrimitive());
  const primitiveAttachedRef = useRef(false);
  // Ichimoku refs
  const ichTenkanRef = useRef<ISeriesApi<any> | null>(null);
  const ichKijunRef = useRef<ISeriesApi<any> | null>(null);
  const ichSenkouARef = useRef<ISeriesApi<any> | null>(null);
  const ichSenkouBRef = useRef<ISeriesApi<any> | null>(null);
  const ichChikouRef = useRef<ISeriesApi<any> | null>(null);
  // PSAR ref
  const psarSeriesRef = useRef<ISeriesApi<any> | null>(null);

  const allCandles = useMemo(() => {
    if (!currentCandle) return candles;
    // Merge current candle efficiently without full array copy when possible
    const lastSec = candles.length > 0 ? Math.floor(candles[candles.length - 1].time / 1000) : -1;
    const curSec = Math.floor(currentCandle.time / 1000);
    if (lastSec === curSec) {
      // Replace last candle in-place view
      const result = candles.slice(0, -1);
      result.push(currentCandle);
      return result;
    }
    // Deduplicate by floored seconds and sort ascending
    const timeMap = new Map<number, Candle>();
    for (const c of candles) {
      timeMap.set(Math.floor(c.time / 1000), c);
    }
    timeMap.set(curSec, currentCandle);
    return Array.from(timeMap.values()).sort((a, b) => a.time - b.time);
  }, [candles, currentCandle]);
  const displayCandles = useMemo(() => chartType === 'heikenAshi' ? computeHeikenAshi(allCandles) : allCandles, [allCandles, chartType]);

  // Create chart once
  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#9ca3af', fontSize: isMobile ? 10 : 12 },
      grid: { vertLines: { visible: showGrid, color: 'rgba(255,255,255,0.04)' }, horzLines: { visible: showGrid, color: 'rgba(255,255,255,0.04)' } },
      rightPriceScale: { visible: showPriceScale, borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.1 } },
      timeScale: { visible: showTimeScale, borderVisible: false, rightOffset: 5, barSpacing: isMobile ? 6 : 8, minBarSpacing: 2, timeVisible: true, secondsVisible: true },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { style: LineStyle.Dashed, width: 1, color: 'rgba(99,102,241,0.5)' }, horzLine: { style: LineStyle.Dashed, width: 1, color: 'rgba(99,102,241,0.5)' } },
      handleScroll: { vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true },
    });
    chartRef.current = chart;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) chart.applyOptions({ width, height });
      }
    });
    ro.observe(containerRef.current);

    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (!range) return;
      const atLive = range.to >= prevCountRef.current - 3;
      if (!atLive && !userScrolledRef.current) { userScrolledRef.current = true; onLiveStatusChange?.(false); }
      else if (atLive && userScrolledRef.current) { userScrolledRef.current = false; onLiveStatusChange?.(true); }
      if (range.from !== null && range.from <= 5) onScrollToEdge?.();
      onVisibleRangeChange?.(range ? { from: range.from, to: range.to } : null);
    });

    return () => {
      ro.disconnect();
      primitiveAttachedRef.current = false;
      chart.remove();
      chartRef.current = null;
      mainSeriesRef.current = null;
      mainSeriesTypeRef.current = '';
      maSeriesRef.current = null;
      emaSeriesRef.current = null;
      bbUpperRef.current = null;
      bbMiddleRef.current = null;
      bbLowerRef.current = null;
      tradeLinesRef.current.clear();
    };
  }, []);

  // Update grid/scale options
  useEffect(() => {
    chartRef.current?.applyOptions({
      grid: { vertLines: { visible: showGrid, color: 'rgba(255,255,255,0.04)' }, horzLines: { visible: showGrid, color: 'rgba(255,255,255,0.04)' } },
      rightPriceScale: { visible: showPriceScale },
      timeScale: { visible: showTimeScale },
    });
  }, [showGrid, showPriceScale, showTimeScale]);

  // Create/recreate main series on chartType change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const seriesType = chartType === 'line' ? 'Line' : chartType === 'area' ? 'Area' : 'Candlestick';
    if (mainSeriesRef.current && mainSeriesTypeRef.current !== seriesType) {
      // Detach primitive before removing series
      if (primitiveAttachedRef.current) {
        try { mainSeriesRef.current.detachPrimitive(drawingPrimitiveRef.current); } catch {}
        primitiveAttachedRef.current = false;
      }
      chart.removeSeries(mainSeriesRef.current);
      mainSeriesRef.current = null;
      [maSeriesRef, emaSeriesRef, bbUpperRef, bbMiddleRef, bbLowerRef, ichTenkanRef, ichKijunRef, ichSenkouARef, ichSenkouBRef, ichChikouRef, psarSeriesRef].forEach(ref => { if (ref.current) { try { chart.removeSeries(ref.current); } catch {} ref.current = null; } });
      tradeLinesRef.current.clear();
    }
    if (!mainSeriesRef.current) {
      if (seriesType === 'Line') {
        mainSeriesRef.current = chart.addSeries(LineSeries, { color: 'hsl(262, 83%, 58%)', lineWidth: 2, crosshairMarkerVisible: true, priceLineVisible: true });
      } else if (seriesType === 'Area') {
        mainSeriesRef.current = chart.addSeries(AreaSeries, { lineColor: 'hsl(262, 83%, 58%)', topColor: 'rgba(139,92,246,0.4)', bottomColor: 'rgba(139,92,246,0.05)', lineWidth: 2, crosshairMarkerVisible: true, priceLineVisible: true });
      } else {
        mainSeriesRef.current = chart.addSeries(CandlestickSeries, { upColor: bullishColor, downColor: bearishColor, borderUpColor: bullishColor, borderDownColor: bearishColor, wickUpColor: bullishColor, wickDownColor: bearishColor, borderVisible: false });
      }
      mainSeriesTypeRef.current = seriesType;

      // Attach drawing primitive to new series
      if (!primitiveAttachedRef.current) {
        mainSeriesRef.current.attachPrimitive(drawingPrimitiveRef.current);
        primitiveAttachedRef.current = true;
      }
    }
  }, [chartType, bullishColor, bearishColor]);

  // Update candle colors
  useEffect(() => {
    if (!mainSeriesRef.current || mainSeriesTypeRef.current !== 'Candlestick') return;
    mainSeriesRef.current.applyOptions({ upColor: bullishColor, downColor: bearishColor, borderUpColor: bullishColor, borderDownColor: bearishColor, wickUpColor: bullishColor, wickDownColor: bearishColor, borderVisible: false });
  }, [bullishColor, bearishColor]);

  // Set data - use update() for current candle changes, setData() only when candle count changes
  const lastSetDataCountRef = useRef(0);
  const lastCandleTimeRef = useRef(0);
  
  useEffect(() => {
    const series = mainSeriesRef.current;
    if (!series || displayCandles.length === 0) return;
    
    const lastCandle = displayCandles[displayCandles.length - 1];
    const candleCountChanged = displayCandles.length !== lastSetDataCountRef.current;
    const newCandleStarted = lastCandle.time !== lastCandleTimeRef.current;
    
    // Full setData when candle count changes or new candle starts
    if (candleCountChanged || newCandleStarted) {
      if (mainSeriesTypeRef.current === 'Candlestick') {
        series.setData(displayCandles.map(c => ({ time: toChartTime(c.time), open: c.open, high: c.high, low: c.low, close: c.close })));
      } else {
        series.setData(displayCandles.map(c => ({ time: toChartTime(c.time), value: c.close })));
      }
      lastSetDataCountRef.current = displayCandles.length;
      lastCandleTimeRef.current = lastCandle.time;
    } else {
      // Only current candle changed - use efficient update()
      try {
        if (mainSeriesTypeRef.current === 'Candlestick') {
          series.update({ time: toChartTime(lastCandle.time), open: lastCandle.open, high: lastCandle.high, low: lastCandle.low, close: lastCandle.close });
        } else {
          series.update({ time: toChartTime(lastCandle.time), value: lastCandle.close });
        }
      } catch {
        // Fallback to setData if update fails
        if (mainSeriesTypeRef.current === 'Candlestick') {
          series.setData(displayCandles.map(c => ({ time: toChartTime(c.time), open: c.open, high: c.high, low: c.low, close: c.close })));
        } else {
          series.setData(displayCandles.map(c => ({ time: toChartTime(c.time), value: c.close })));
        }
        lastSetDataCountRef.current = displayCandles.length;
        lastCandleTimeRef.current = lastCandle.time;
      }
    }
    
    if (isAtLive) chartRef.current?.timeScale().scrollToRealTime();
    prevCountRef.current = displayCandles.length;
  }, [displayCandles, isAtLive]);

  // Overlay indicators
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !mainSeriesRef.current) return;
    const makeLineData = (arr: number[]): LineData[] => {
      const d: LineData[] = [];
      arr.forEach((val, i) => { if (!isNaN(val) && i < displayCandles.length) d.push({ time: toChartTime(displayCandles[i].time), value: val }); });
      return d;
    };
    const ensureLine = (ref: React.MutableRefObject<ISeriesApi<any> | null>, color: string, style?: LineStyle) => {
      if (!ref.current) ref.current = chart.addSeries(LineSeries, { color, lineWidth: 1, lineStyle: style, priceLineVisible: false, crosshairMarkerVisible: false, lastValueVisible: false });
      return ref.current;
    };
    const removeLine = (ref: React.MutableRefObject<ISeriesApi<any> | null>) => {
      if (ref.current) { try { chart.removeSeries(ref.current); } catch {} ref.current = null; }
    };

    if (indicators.ma?.length) { ensureLine(maSeriesRef, '#fbbf24').setData(makeLineData(indicators.ma)); } else removeLine(maSeriesRef);
    if (indicators.ema?.length) { ensureLine(emaSeriesRef, '#8b5cf6').setData(makeLineData(indicators.ema)); } else removeLine(emaSeriesRef);
    if (indicators.bollinger) {
      ensureLine(bbUpperRef, 'rgba(6,182,212,0.5)', LineStyle.Dotted).setData(makeLineData(indicators.bollinger.upper));
      ensureLine(bbMiddleRef, 'rgba(6,182,212,0.8)', LineStyle.Dashed).setData(makeLineData(indicators.bollinger.middle));
      ensureLine(bbLowerRef, 'rgba(6,182,212,0.5)', LineStyle.Dotted).setData(makeLineData(indicators.bollinger.lower));
    } else { removeLine(bbUpperRef); removeLine(bbMiddleRef); removeLine(bbLowerRef); }

    // Ichimoku Cloud
    if (indicators.ichimoku) {
      const ich = indicators.ichimoku;
      ensureLine(ichTenkanRef, '#e11d48').setData(makeLineData(ich.tenkan));
      ensureLine(ichKijunRef, '#2563eb').setData(makeLineData(ich.kijun));
      ensureLine(ichSenkouARef, 'rgba(34, 197, 94, 0.6)').setData(makeLineData(ich.senkouA));
      ensureLine(ichSenkouBRef, 'rgba(239, 68, 68, 0.6)').setData(makeLineData(ich.senkouB));
      ensureLine(ichChikouRef, 'rgba(168, 85, 247, 0.7)').setData(makeLineData(ich.chikou));
    } else {
      removeLine(ichTenkanRef); removeLine(ichKijunRef); removeLine(ichSenkouARef); removeLine(ichSenkouBRef); removeLine(ichChikouRef);
    }

    // Parabolic SAR
    if (indicators.psar?.length) {
      if (!psarSeriesRef.current) {
        psarSeriesRef.current = chart.addSeries(LineSeries, { color: '#f97316', lineWidth: 1, lineStyle: LineStyle.SparseDotted, pointMarkersVisible: true, pointMarkersRadius: 2, priceLineVisible: false, crosshairMarkerVisible: false, lastValueVisible: false });
      }
      psarSeriesRef.current.setData(makeLineData(indicators.psar));
    } else { removeLine(psarSeriesRef); }
  }, [indicators, displayCandles]);

  // Trade entry price lines - deduplicate by price to avoid overlap
  useEffect(() => {
    const series = mainSeriesRef.current;
    if (!series) return;
    tradeLinesRef.current.forEach(line => { try { series.removePriceLine(line); } catch {} });
    tradeLinesRef.current.clear();
    
    // Group trades by price to avoid overlapping lines
    const priceGroups = new Map<string, { isCall: boolean; totalAmount: number; count: number; id: string }>();
    openTrades.forEach(trade => {
      if (trade.status !== 'open') return;
      const priceKey = trade.entry_price.toFixed(6);
      const existing = priceGroups.get(priceKey);
      if (existing) {
        existing.totalAmount += trade.amount;
        existing.count += 1;
      } else {
        priceGroups.set(priceKey, { isCall: trade.direction === 'call', totalAmount: trade.amount, count: 1, id: trade.id });
      }
    });
    
    priceGroups.forEach((group, priceKey) => {
      const price = parseFloat(priceKey);
      const label = group.count > 1 
        ? `${group.isCall ? '▲' : '▼'} $${group.totalAmount} (${group.count})`
        : `${group.isCall ? '▲' : '▼'} $${group.totalAmount}`;
      try {
        const pl = series.createPriceLine({ 
          price, 
          color: group.isCall ? '#22c55e' : '#ef4444', 
          lineWidth: 2, 
          lineStyle: LineStyle.Dashed, 
          axisLabelVisible: true, 
          title: label 
        });
        tradeLinesRef.current.set(group.id, pl);
      } catch {}
    });
  }, [openTrades]);

  // Scroll to live
  useEffect(() => { if (isAtLive) chartRef.current?.timeScale().scrollToRealTime(); }, [isAtLive]);

  // Update drawing primitive when drawings change
  useEffect(() => {
    drawingPrimitiveRef.current.setDrawings(
      drawings || [],
      activeDrawing || null,
      selectedDrawingId || null
    );
  }, [drawings, activeDrawing, selectedDrawingId]);

  // Mouse/touch event handlers for drawing
  const isDrawingActive = activeTool && activeTool !== 'none' && activeTool !== 'crosshair';

  // Drag-to-move state
  const dragStateRef = useRef<{ drawingId: string; lastPrice: number; lastTimeMs: number } | null>(null);
  const resizeStateRef = useRef<{ drawingId: string; pointIndex: number } | null>(null);

  // Snap point to nearest OHLC value of the closest candle (binary search for O(log n))
  const snapToOHLC = useCallback((point: { price: number; timeMs: number }): { price: number; timeMs: number } => {
    if (!magnetEnabled || !candles || candles.length === 0) return point;

    // Binary search for closest candle by time
    let lo = 0, hi = candles.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (candles[mid].time < point.timeMs) lo = mid + 1;
      else hi = mid;
    }
    // Check neighbors for closest
    let bestIdx = lo;
    if (lo > 0 && Math.abs(candles[lo - 1].time - point.timeMs) < Math.abs(candles[lo].time - point.timeMs)) {
      bestIdx = lo - 1;
    }
    const bestCandle = candles[bestIdx];

    const ohlc = [bestCandle.open, bestCandle.high, bestCandle.low, bestCandle.close];
    let snappedPrice = ohlc[0];
    let bestPriceDist = Math.abs(ohlc[0] - point.price);
    for (let i = 1; i < 4; i++) {
      const dist = Math.abs(ohlc[i] - point.price);
      if (dist < bestPriceDist) {
        bestPriceDist = dist;
        snappedPrice = ohlc[i];
      }
    }

    return { price: snappedPrice, timeMs: bestCandle.time };
  }, [magnetEnabled, candles]);

  const getRawPointFromEvent = useCallback((e: React.MouseEvent | React.TouchEvent): { price: number; timeMs: number } | null => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();

    let clientX: number, clientY: number;
    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    return drawingPrimitiveRef.current.pixelToPoint(x, y);
  }, []);

  const getPointFromEvent = useCallback((e: React.MouseEvent | React.TouchEvent): { price: number; timeMs: number } | null => {
    const raw = getRawPointFromEvent(e);
    if (!raw) return null;
    return snapToOHLC(raw);
  }, [getRawPointFromEvent, snapToOHLC]);

  const getPixelFromEvent = useCallback((e: React.MouseEvent | React.TouchEvent): { x: number; y: number } | null => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    let clientX: number, clientY: number;
    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    return { x: clientX - rect.left, y: clientY - rect.top };
  }, []);

  const handlePointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (isDrawingActive) {
      if ('touches' in e) e.preventDefault(); // Prevent scroll while drawing
      if (!onDrawingStart) return;
      const point = getPointFromEvent(e);
      if (point) onDrawingStart(point.price, point.timeMs);
      return;
    }

    // When no drawing tool active, check for hit on existing drawing
    if (drawings && drawings.length > 0) {
      const px = getPixelFromEvent(e);
      if (!px) return;

      // Check resize handles first (only on selected drawing)
      if (selectedDrawingId && onResizeDrawingPoint) {
        const resizeHit = drawingPrimitiveRef.current.resizeHandleHitTest(px.x, px.y, 14);
        if (resizeHit) {
          resizeStateRef.current = resizeHit;
          const chart = chartRef.current;
          if (chart) {
            chart.applyOptions({
              handleScroll: { mouseWheel: true, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
              handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: false },
            });
          }
          return;
        }
      }

      const hitId = drawingPrimitiveRef.current.drawingHitTest(px.x, px.y, 20);

      if (onSelectDrawing) onSelectDrawing(hitId);

      // Start drag if we hit a drawing
      if (hitId && onMoveDrawing) {
        const rawPoint = getRawPointFromEvent(e);
        if (rawPoint) {
          dragStateRef.current = { drawingId: hitId, lastPrice: rawPoint.price, lastTimeMs: rawPoint.timeMs };
          const chart = chartRef.current;
          if (chart) {
            chart.applyOptions({
              handleScroll: { mouseWheel: true, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
              handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: false },
            });
          }
        }
      }
    }
  }, [isDrawingActive, onDrawingStart, getPointFromEvent, getPixelFromEvent, getRawPointFromEvent, onSelectDrawing, onMoveDrawing, onResizeDrawingPoint, drawings, selectedDrawingId]);

  // Throttled pointer move to reduce re-renders during drawing/drag
  const lastMoveRef = useRef(0);
  const handlePointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const now = performance.now();
    if (now - lastMoveRef.current < 16) return; // ~60fps throttle
    lastMoveRef.current = now;

    // Handle resize
    if (resizeStateRef.current && onResizeDrawingPoint) {
      const point = getPointFromEvent(e);
      if (point) {
        onResizeDrawingPoint(resizeStateRef.current.drawingId, resizeStateRef.current.pointIndex, point.price, point.timeMs);
      }
      return;
    }

    // Handle drag-to-move
    if (dragStateRef.current && onMoveDrawing) {
      const rawPoint = getRawPointFromEvent(e);
      if (rawPoint) {
        const deltaPrice = rawPoint.price - dragStateRef.current.lastPrice;
        const deltaTimeMs = rawPoint.timeMs - dragStateRef.current.lastTimeMs;
        onMoveDrawing(dragStateRef.current.drawingId, deltaPrice, deltaTimeMs);
        dragStateRef.current.lastPrice = rawPoint.price;
        dragStateRef.current.lastTimeMs = rawPoint.timeMs;
      }
      return;
    }

    if (!isDrawingActive || !onDrawingMove) return;
    const point = getPointFromEvent(e);
    if (point) onDrawingMove(point.price, point.timeMs);
  }, [isDrawingActive, onDrawingMove, getPointFromEvent, getRawPointFromEvent, onMoveDrawing, onResizeDrawingPoint]);

  const handlePointerUp = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    // End resize
    if (resizeStateRef.current) {
      resizeStateRef.current = null;
      const chart = chartRef.current;
      if (chart) {
        chart.applyOptions({
          handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
          handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
        });
      }
      return;
    }

    // End drag-to-move
    if (dragStateRef.current) {
      dragStateRef.current = null;
      const chart = chartRef.current;
      if (chart) {
        chart.applyOptions({
          handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
          handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
        });
      }
      return;
    }

    if (!isDrawingActive || !onDrawingEnd) return;

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    let clientX: number, clientY: number;
    if ('changedTouches' in e) {
      clientX = e.changedTouches[0].clientX;
      clientY = e.changedTouches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const point = drawingPrimitiveRef.current.pixelToPoint(x, y);
    if (point) onDrawingEnd(point.price, point.timeMs);
  }, [isDrawingActive, onDrawingEnd]);

  // Native event listeners with capture:true to intercept events BEFORE lightweight-charts swallows them
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const pointerDown = (e: MouseEvent | TouchEvent) => {
      const synth = e as any;
      if (isDrawingActive) {
        if ('touches' in e) e.preventDefault();
        if (!onDrawingStart) return;
        const point = getPointFromNative(e);
        if (point) onDrawingStart(point.price, point.timeMs);
        return;
      }
      // Check hit on existing drawings
      if (drawings && drawings.length > 0) {
        const px = getPixelFromNative(e);
        if (!px) return;
        if (selectedDrawingId && onResizeDrawingPoint) {
          const resizeHit = drawingPrimitiveRef.current.resizeHandleHitTest(px.x, px.y, 14);
          if (resizeHit) {
            resizeStateRef.current = resizeHit;
            chartRef.current?.applyOptions({
              handleScroll: { mouseWheel: true, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
              handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: false },
            });
            return;
          }
        }
        const hitId = drawingPrimitiveRef.current.drawingHitTest(px.x, px.y, 20);
        onSelectDrawing?.(hitId);
        if (hitId && onMoveDrawing) {
          const rawPoint = getRawPointFromNative(e);
          if (rawPoint) {
            dragStateRef.current = { drawingId: hitId, lastPrice: rawPoint.price, lastTimeMs: rawPoint.timeMs };
            chartRef.current?.applyOptions({
              handleScroll: { mouseWheel: true, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
              handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: false },
            });
          }
        }
      }
    };

    const pointerMove = (e: MouseEvent | TouchEvent) => {
      const now = performance.now();
      if (now - lastMoveRef.current < 16) return;
      lastMoveRef.current = now;

      if (isDrawingActive || dragStateRef.current || resizeStateRef.current) {
        if ('touches' in e) e.preventDefault();
      }

      if (resizeStateRef.current && onResizeDrawingPoint) {
        const point = getPointFromNative(e);
        if (point) onResizeDrawingPoint(resizeStateRef.current.drawingId, resizeStateRef.current.pointIndex, point.price, point.timeMs);
        return;
      }
      if (dragStateRef.current && onMoveDrawing) {
        const rawPoint = getRawPointFromNative(e);
        if (rawPoint) {
          onMoveDrawing(dragStateRef.current.drawingId, rawPoint.price - dragStateRef.current.lastPrice, rawPoint.timeMs - dragStateRef.current.lastTimeMs);
          dragStateRef.current.lastPrice = rawPoint.price;
          dragStateRef.current.lastTimeMs = rawPoint.timeMs;
        }
        return;
      }
      if (!isDrawingActive || !onDrawingMove) return;
      const point = getPointFromNative(e);
      if (point) onDrawingMove(point.price, point.timeMs);
    };

    const pointerUp = (e: MouseEvent | TouchEvent) => {
      if (resizeStateRef.current) {
        resizeStateRef.current = null;
        chartRef.current?.applyOptions({
          handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
          handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
        });
        return;
      }
      if (dragStateRef.current) {
        dragStateRef.current = null;
        chartRef.current?.applyOptions({
          handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
          handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
        });
        return;
      }
      if (!isDrawingActive || !onDrawingEnd) return;
      const rect = container.getBoundingClientRect();
      let clientX: number, clientY: number;
      if ('changedTouches' in e) {
        clientX = e.changedTouches[0].clientX;
        clientY = e.changedTouches[0].clientY;
      } else {
        clientX = (e as MouseEvent).clientX;
        clientY = (e as MouseEvent).clientY;
      }
      const point = drawingPrimitiveRef.current.pixelToPoint(clientX - rect.left, clientY - rect.top);
      if (point) onDrawingEnd(point.price, point.timeMs);
    };

    // Use capture phase to intercept before lwc's internal handlers
    container.addEventListener('mousedown', pointerDown, { capture: true });
    container.addEventListener('mousemove', pointerMove, { capture: true });
    container.addEventListener('mouseup', pointerUp, { capture: true });
    container.addEventListener('touchstart', pointerDown, { capture: true, passive: false });
    container.addEventListener('touchmove', pointerMove, { capture: true, passive: false });
    container.addEventListener('touchend', pointerUp, { capture: true });

    return () => {
      container.removeEventListener('mousedown', pointerDown, { capture: true });
      container.removeEventListener('mousemove', pointerMove, { capture: true });
      container.removeEventListener('mouseup', pointerUp, { capture: true });
      container.removeEventListener('touchstart', pointerDown, { capture: true });
      container.removeEventListener('touchmove', pointerMove, { capture: true });
      container.removeEventListener('touchend', pointerUp, { capture: true });
    };
  }, [isDrawingActive, onDrawingStart, onDrawingMove, onDrawingEnd, onSelectDrawing, onMoveDrawing, onResizeDrawingPoint, drawings, selectedDrawingId, magnetEnabled, candles]);

  // Disable chart interaction when drawing
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    if (isDrawingActive) {
      chart.applyOptions({
        handleScroll: { mouseWheel: true, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
        handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: false },
      });
    } else {
      chart.applyOptions({
        handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
        handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
      });
    }
  }, [isDrawingActive]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ minHeight: 200, touchAction: isDrawingActive ? 'none' : undefined, cursor: isDrawingActive ? 'crosshair' : (selectedDrawingId ? 'grab' : undefined) }}
    />
  );
};

export default React.memo(LWChartCore);
