import React, { useEffect, useRef, useMemo } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  LineData,
  AreaData,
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

interface IndicatorData {
  ma?: number[];
  ema?: number[];
  bollinger?: { upper: number[]; middle: number[]; lower: number[] };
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
  profitPercentage?: number;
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
  isAtLive, onScrollToEdge, onLiveStatusChange,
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

  const allCandles = useMemo(() => currentCandle ? [...candles, currentCandle] : candles, [candles, currentCandle]);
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
    });

    return () => { ro.disconnect(); chart.remove(); chartRef.current = null; mainSeriesRef.current = null; mainSeriesTypeRef.current = ''; maSeriesRef.current = null; emaSeriesRef.current = null; bbUpperRef.current = null; bbMiddleRef.current = null; bbLowerRef.current = null; tradeLinesRef.current.clear(); };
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
      chart.removeSeries(mainSeriesRef.current);
      mainSeriesRef.current = null;
      [maSeriesRef, emaSeriesRef, bbUpperRef, bbMiddleRef, bbLowerRef].forEach(ref => { if (ref.current) { try { chart.removeSeries(ref.current); } catch {} ref.current = null; } });
      tradeLinesRef.current.clear();
    }
    if (!mainSeriesRef.current) {
      if (seriesType === 'Line') {
        mainSeriesRef.current = chart.addSeries(LineSeries, { color: 'hsl(262, 83%, 58%)', lineWidth: 2, crosshairMarkerVisible: true, priceLineVisible: true });
      } else if (seriesType === 'Area') {
        mainSeriesRef.current = chart.addSeries(AreaSeries, { lineColor: 'hsl(262, 83%, 58%)', topColor: 'rgba(139,92,246,0.4)', bottomColor: 'rgba(139,92,246,0.05)', lineWidth: 2, crosshairMarkerVisible: true, priceLineVisible: true });
      } else {
        mainSeriesRef.current = chart.addSeries(CandlestickSeries, { upColor: bullishColor, downColor: bearishColor, borderUpColor: bullishColor, borderDownColor: bearishColor, wickUpColor: bullishColor, wickDownColor: bearishColor });
      }
      mainSeriesTypeRef.current = seriesType;
    }
  }, [chartType, bullishColor, bearishColor]);

  // Update candle colors
  useEffect(() => {
    if (!mainSeriesRef.current || mainSeriesTypeRef.current !== 'Candlestick') return;
    mainSeriesRef.current.applyOptions({ upColor: bullishColor, downColor: bearishColor, borderUpColor: bullishColor, borderDownColor: bearishColor, wickUpColor: bullishColor, wickDownColor: bearishColor });
  }, [bullishColor, bearishColor]);

  // Set data
  useEffect(() => {
    const series = mainSeriesRef.current;
    if (!series || displayCandles.length === 0) return;
    if (mainSeriesTypeRef.current === 'Candlestick') {
      series.setData(displayCandles.map(c => ({ time: toChartTime(c.time), open: c.open, high: c.high, low: c.low, close: c.close })));
    } else {
      series.setData(displayCandles.map(c => ({ time: toChartTime(c.time), value: c.close })));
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
  }, [indicators, displayCandles]);

  // Trade entry price lines
  useEffect(() => {
    const series = mainSeriesRef.current;
    if (!series) return;
    tradeLinesRef.current.forEach(line => { try { series.removePriceLine(line); } catch {} });
    tradeLinesRef.current.clear();
    openTrades.forEach(trade => {
      if (trade.status !== 'open') return;
      const isCall = trade.direction === 'call';
      try {
        const pl = series.createPriceLine({ price: trade.entry_price, color: isCall ? '#22c55e' : '#ef4444', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: `${isCall ? '▲' : '▼'} $${trade.amount}` });
        tradeLinesRef.current.set(trade.id, pl);
      } catch {}
    });
  }, [openTrades]);

  // Scroll to live
  useEffect(() => { if (isAtLive) chartRef.current?.timeScale().scrollToRealTime(); }, [isAtLive]);

  return <div ref={containerRef} className="w-full h-full" style={{ minHeight: 200 }} />;
};

export default React.memo(LWChartCore);
