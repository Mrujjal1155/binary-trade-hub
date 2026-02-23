import React, { useEffect, useRef, useMemo } from 'react';
import { createChart, IChartApi, ISeriesApi, LineSeries, HistogramSeries, Time } from 'lightweight-charts';
import type { VisibleLogicalRange } from './LWChartCore';

// Shared helper: convert candle timestamps (ms) to lightweight-charts Time (unix seconds)
const toTime = (ms: number): Time => Math.floor(ms / 1000) as Time;

// ============ Shared mini-chart hook with one-way sync ============
function useMiniChart(
  containerRef: React.RefObject<HTMLDivElement | null>,
  height: number,
  visibleRange?: VisibleLogicalRange | null
) {
  const chartRef = useRef<IChartApi | null>(null);
  const isSyncingRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      height,
      autoSize: true,
      layout: {
        background: { color: 'transparent' },
        textColor: '#6b7280',
        fontSize: 9,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: 'rgba(255,255,255,0.06)', style: 2 },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.05, bottom: 0.05 },
      },
      timeScale: {
        visible: false,
        borderVisible: false,
      },
      crosshair: {
        horzLine: { visible: false },
        vertLine: { visible: false },
      },
      handleScroll: false,
      handleScale: false,
    });

    chartRef.current = chart;

    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [height]);

  // One-way sync: main chart (leader) → sub-panel (follower)
  // isSyncing guard prevents any feedback loop or jitter
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !visibleRange) return;
    if (isSyncingRef.current) return;

    isSyncingRef.current = true;
    try {
      chart.timeScale().setVisibleLogicalRange(visibleRange);
    } catch {
      // Range may be invalid if data not yet loaded
    }
    // Release lock after a frame to avoid re-entrant updates
    requestAnimationFrame(() => {
      isSyncingRef.current = false;
    });
  }, [visibleRange]);

  return chartRef;
}

// ============ RSI Panel ============
interface RSIPanelProps {
  data: number[];
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const RSIPanel: React.FC<RSIPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ob70Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const os30Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const mid50Ref = useRef<ISeriesApi<'Line'> | null>(null);

  const currentRSI = useMemo(() => {
    const valid = data.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data]);

  const rsiColor = currentRSI !== undefined && currentRSI >= 70
    ? '#ef4444'
    : currentRSI !== undefined && currentRSI <= 30
      ? '#22c55e'
      : '#a855f7';

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    // Create series on first data
    if (!seriesRef.current) {
      // Level lines
      ob70Ref.current = chart.addSeries(LineSeries, {
        color: 'rgba(239, 68, 68, 0.4)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      os30Ref.current = chart.addSeries(LineSeries, {
        color: 'rgba(34, 197, 94, 0.4)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      mid50Ref.current = chart.addSeries(LineSeries, {
        color: 'rgba(255, 255, 255, 0.15)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      seriesRef.current = chart.addSeries(LineSeries, {
        color: '#a855f7',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });

      chart.priceScale('right').applyOptions({
        scaleMargins: { top: 0.05, bottom: 0.05 },
        autoScale: false,
      });
    }

    // Build data points
    const points: { time: Time; value: number }[] = [];
    const levelData70: { time: Time; value: number }[] = [];
    const levelData30: { time: Time; value: number }[] = [];
    const levelData50: { time: Time; value: number }[] = [];

    for (let i = 0; i < data.length; i++) {
      if (i >= timestamps.length) break;
      const t = toTime(timestamps[i]);
      levelData70.push({ time: t, value: 70 });
      levelData30.push({ time: t, value: 30 });
      levelData50.push({ time: t, value: 50 });
      if (!isNaN(data[i])) {
        points.push({ time: t, value: data[i] });
      }
    }

    ob70Ref.current?.setData(levelData70);
    os30Ref.current?.setData(levelData30);
    mid50Ref.current?.setData(levelData50);
    seriesRef.current?.setData(points);

    // Fix scale to 0-100
    chart.priceScale('right').applyOptions({
      autoScale: false,
    });

  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-purple-400">RSI (14)</span>
          {currentRSI !== undefined && (
            <span className="text-[10px] sm:text-xs font-bold" style={{ color: rsiColor }}>
              {currentRSI.toFixed(1)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] text-muted-foreground">
          <span className="text-success">30 OS</span>
          <span className="text-destructive">70 OB</span>
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ MACD Panel ============
interface MACDPanelProps {
  data: {
    macd: number[];
    signal: number[];
    histogram: number[];
  };
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const MACDPanel: React.FC<MACDPanelProps> = ({ data, timestamps, height = 90, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const histRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const macdRef = useRef<ISeriesApi<'Line'> | null>(null);
  const sigRef = useRef<ISeriesApi<'Line'> | null>(null);
  const zeroRef = useRef<ISeriesApi<'Line'> | null>(null);

  const currentMACD = useMemo(() => data.macd.filter(v => !isNaN(v)).pop(), [data.macd]);
  const currentSignal = useMemo(() => data.signal.filter(v => !isNaN(v)).pop(), [data.signal]);
  const currentHist = useMemo(() => data.histogram.filter(v => !isNaN(v)).pop(), [data.histogram]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!histRef.current) {
      zeroRef.current = chart.addSeries(LineSeries, {
        color: 'rgba(255, 255, 255, 0.2)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      histRef.current = chart.addSeries(HistogramSeries, {
        priceLineVisible: false,
        lastValueVisible: false,
      });
      sigRef.current = chart.addSeries(LineSeries, {
        color: '#f97316',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      macdRef.current = chart.addSeries(LineSeries, {
        color: '#06b6d4',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
    }

    const histData: { time: Time; value: number; color: string }[] = [];
    const macdData: { time: Time; value: number }[] = [];
    const sigData: { time: Time; value: number }[] = [];
    const zeroData: { time: Time; value: number }[] = [];

    for (let i = 0; i < timestamps.length && i < data.macd.length; i++) {
      const t = toTime(timestamps[i]);
      zeroData.push({ time: t, value: 0 });
      if (!isNaN(data.histogram[i])) {
        histData.push({
          time: t,
          value: data.histogram[i],
          color: data.histogram[i] >= 0 ? 'rgba(34, 197, 94, 0.6)' : 'rgba(239, 68, 68, 0.6)',
        });
      }
      if (!isNaN(data.macd[i])) macdData.push({ time: t, value: data.macd[i] });
      if (!isNaN(data.signal[i])) sigData.push({ time: t, value: data.signal[i] });
    }

    zeroRef.current?.setData(zeroData);
    histRef.current?.setData(histData);
    sigRef.current?.setData(sigData);
    macdRef.current?.setData(macdData);

  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-cyan-400">MACD</span>
          <span className="text-[8px] sm:text-[10px] text-muted-foreground hidden sm:inline">(12, 26, 9)</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 text-[8px] sm:text-[9px]">
          {currentMACD !== undefined && (
            <span className="text-cyan-400">
              <span className="hidden sm:inline">MACD: </span>
              <span className="font-bold">{currentMACD.toFixed(2)}</span>
            </span>
          )}
          {currentSignal !== undefined && (
            <span className="text-orange-400 hidden sm:inline">
              Signal: <span className="font-bold">{currentSignal.toFixed(2)}</span>
            </span>
          )}
          {currentHist !== undefined && (
            <span className={currentHist >= 0 ? 'text-success' : 'text-destructive'}>
              <span className="hidden sm:inline">Hist: </span>
              <span className="font-bold">{currentHist.toFixed(2)}</span>
            </span>
          )}
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ Williams %R Panel ============
interface WilliamsRPanelProps {
  data: number[];
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const WilliamsRPanel: React.FC<WilliamsRPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ob20Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const os80Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const mid50Ref = useRef<ISeriesApi<'Line'> | null>(null);

  const currentVal = useMemo(() => {
    const valid = data.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data]);

  const lineColor = currentVal !== undefined && currentVal >= -20
    ? '#ef4444'
    : currentVal !== undefined && currentVal <= -80
      ? '#22c55e'
      : '#f59e0b';

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!seriesRef.current) {
      ob20Ref.current = chart.addSeries(LineSeries, {
        color: 'rgba(239, 68, 68, 0.4)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      os80Ref.current = chart.addSeries(LineSeries, {
        color: 'rgba(34, 197, 94, 0.4)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      mid50Ref.current = chart.addSeries(LineSeries, {
        color: 'rgba(255, 255, 255, 0.15)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      seriesRef.current = chart.addSeries(LineSeries, {
        color: '#f59e0b',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
    }

    const points: { time: Time; value: number }[] = [];
    const level20: { time: Time; value: number }[] = [];
    const level80: { time: Time; value: number }[] = [];
    const level50: { time: Time; value: number }[] = [];

    for (let i = 0; i < data.length && i < timestamps.length; i++) {
      const t = toTime(timestamps[i]);
      level20.push({ time: t, value: -20 });
      level80.push({ time: t, value: -80 });
      level50.push({ time: t, value: -50 });
      if (!isNaN(data[i])) {
        points.push({ time: t, value: data[i] });
      }
    }

    ob20Ref.current?.setData(level20);
    os80Ref.current?.setData(level80);
    mid50Ref.current?.setData(level50);
    seriesRef.current?.setData(points);

  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-amber-400">Williams %R (14)</span>
          {currentVal !== undefined && (
            <span className="text-[10px] sm:text-xs font-bold" style={{ color: lineColor }}>
              {currentVal.toFixed(1)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] text-muted-foreground">
          <span className="text-destructive">-20 OB</span>
          <span className="text-success">-80 OS</span>
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ Momentum Panel ============
interface MomentumPanelProps {
  data: number[];
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const MomentumPanel: React.FC<MomentumPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const zeroRef = useRef<ISeriesApi<'Line'> | null>(null);

  const currentVal = useMemo(() => {
    const valid = data.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data]);

  const lineColor = currentVal !== undefined && currentVal >= 0 ? '#22c55e' : '#ef4444';

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!seriesRef.current) {
      zeroRef.current = chart.addSeries(LineSeries, {
        color: 'rgba(255, 255, 255, 0.2)',
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      seriesRef.current = chart.addSeries(LineSeries, {
        color: '#10b981',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
    }

    const points: { time: Time; value: number }[] = [];
    const zeroData: { time: Time; value: number }[] = [];

    for (let i = 0; i < data.length && i < timestamps.length; i++) {
      const t = toTime(timestamps[i]);
      zeroData.push({ time: t, value: 0 });
      if (!isNaN(data[i])) {
        points.push({ time: t, value: data[i] });
      }
    }

    zeroRef.current?.setData(zeroData);
    seriesRef.current?.setData(points);

  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-emerald-400">Momentum (10)</span>
          {currentVal !== undefined && (
            <span className="text-[10px] sm:text-xs font-bold" style={{ color: lineColor }}>
              {currentVal.toFixed(2)}
            </span>
          )}
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};
