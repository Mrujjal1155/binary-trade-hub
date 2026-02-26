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

// ============ Stochastic Panel ============
interface StochasticPanelProps {
  data: { k: number[]; d: number[] };
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const StochasticPanel: React.FC<StochasticPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const kRef = useRef<ISeriesApi<'Line'> | null>(null);
  const dRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ob80Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const os20Ref = useRef<ISeriesApi<'Line'> | null>(null);

  const currentK = useMemo(() => {
    const valid = data.k.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data.k]);

  const currentD = useMemo(() => {
    const valid = data.d.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data.d]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!kRef.current) {
      ob80Ref.current = chart.addSeries(LineSeries, { color: 'rgba(239, 68, 68, 0.4)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      os20Ref.current = chart.addSeries(LineSeries, { color: 'rgba(34, 197, 94, 0.4)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      dRef.current = chart.addSeries(LineSeries, { color: '#f97316', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      kRef.current = chart.addSeries(LineSeries, { color: '#3b82f6', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    }

    const kData: { time: Time; value: number }[] = [];
    const dData: { time: Time; value: number }[] = [];
    const level80: { time: Time; value: number }[] = [];
    const level20: { time: Time; value: number }[] = [];

    for (let i = 0; i < timestamps.length && i < data.k.length; i++) {
      const t = toTime(timestamps[i]);
      level80.push({ time: t, value: 80 });
      level20.push({ time: t, value: 20 });
      if (!isNaN(data.k[i])) kData.push({ time: t, value: data.k[i] });
      if (!isNaN(data.d[i])) dData.push({ time: t, value: data.d[i] });
    }

    ob80Ref.current?.setData(level80);
    os20Ref.current?.setData(level20);
    kRef.current?.setData(kData);
    dRef.current?.setData(dData);
  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-blue-400">Stochastic (14, 3)</span>
          {currentK !== undefined && <span className="text-[10px] sm:text-xs font-bold text-blue-400">%K {currentK.toFixed(1)}</span>}
          {currentD !== undefined && <span className="text-[10px] sm:text-xs font-bold text-orange-400">%D {currentD.toFixed(1)}</span>}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] text-muted-foreground">
          <span className="text-destructive">80 OB</span>
          <span className="text-success">20 OS</span>
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ ATR Panel ============
interface ATRPanelProps {
  data: number[];
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const ATRPanel: React.FC<ATRPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  const currentVal = useMemo(() => {
    const valid = data.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!seriesRef.current) {
      seriesRef.current = chart.addSeries(LineSeries, { color: '#f59e0b', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    }

    const points: { time: Time; value: number }[] = [];
    for (let i = 0; i < data.length && i < timestamps.length; i++) {
      const t = toTime(timestamps[i]);
      if (!isNaN(data[i])) points.push({ time: t, value: data[i] });
    }
    seriesRef.current?.setData(points);
  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-amber-400">ATR (14)</span>
          {currentVal !== undefined && <span className="text-[10px] sm:text-xs font-bold text-amber-400">{currentVal.toFixed(4)}</span>}
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ CCI Panel ============
interface CCIPanelProps {
  data: number[];
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const CCIPanel: React.FC<CCIPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ob100Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const os100Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const zeroRef = useRef<ISeriesApi<'Line'> | null>(null);

  const currentVal = useMemo(() => {
    const valid = data.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data]);

  const lineColor = currentVal !== undefined && currentVal >= 100 ? '#ef4444' : currentVal !== undefined && currentVal <= -100 ? '#22c55e' : '#ec4899';

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!seriesRef.current) {
      ob100Ref.current = chart.addSeries(LineSeries, { color: 'rgba(239, 68, 68, 0.4)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      os100Ref.current = chart.addSeries(LineSeries, { color: 'rgba(34, 197, 94, 0.4)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      zeroRef.current = chart.addSeries(LineSeries, { color: 'rgba(255, 255, 255, 0.15)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      seriesRef.current = chart.addSeries(LineSeries, { color: '#ec4899', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    }

    const points: { time: Time; value: number }[] = [];
    const level100: { time: Time; value: number }[] = [];
    const levelM100: { time: Time; value: number }[] = [];
    const zeroData: { time: Time; value: number }[] = [];

    for (let i = 0; i < data.length && i < timestamps.length; i++) {
      const t = toTime(timestamps[i]);
      level100.push({ time: t, value: 100 });
      levelM100.push({ time: t, value: -100 });
      zeroData.push({ time: t, value: 0 });
      if (!isNaN(data[i])) points.push({ time: t, value: data[i] });
    }

    ob100Ref.current?.setData(level100);
    os100Ref.current?.setData(levelM100);
    zeroRef.current?.setData(zeroData);
    seriesRef.current?.setData(points);
  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-pink-400">CCI (20)</span>
          {currentVal !== undefined && (
            <span className="text-[10px] sm:text-xs font-bold" style={{ color: lineColor }}>
              {currentVal.toFixed(1)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] text-muted-foreground">
          <span className="text-destructive">+100 OB</span>
          <span className="text-success">-100 OS</span>
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ ADX Panel ============
interface ADXPanelProps {
  data: { adx: number[]; plusDI: number[]; minusDI: number[] };
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const ADXPanel: React.FC<ADXPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const adxRef = useRef<ISeriesApi<'Line'> | null>(null);
  const plusRef = useRef<ISeriesApi<'Line'> | null>(null);
  const minusRef = useRef<ISeriesApi<'Line'> | null>(null);
  const level25Ref = useRef<ISeriesApi<'Line'> | null>(null);

  const currentADX = useMemo(() => {
    const valid = data.adx.filter(v => !isNaN(v));
    return valid.length > 0 ? valid[valid.length - 1] : undefined;
  }, [data.adx]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!adxRef.current) {
      level25Ref.current = chart.addSeries(LineSeries, { color: 'rgba(255, 255, 255, 0.15)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      plusRef.current = chart.addSeries(LineSeries, { color: '#22c55e', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      minusRef.current = chart.addSeries(LineSeries, { color: '#ef4444', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      adxRef.current = chart.addSeries(LineSeries, { color: '#8b5cf6', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    }

    const adxData: { time: Time; value: number }[] = [];
    const plusData: { time: Time; value: number }[] = [];
    const minusData: { time: Time; value: number }[] = [];
    const level25Data: { time: Time; value: number }[] = [];

    for (let i = 0; i < timestamps.length && i < data.adx.length; i++) {
      const t = toTime(timestamps[i]);
      level25Data.push({ time: t, value: 25 });
      if (!isNaN(data.adx[i])) adxData.push({ time: t, value: data.adx[i] });
      if (!isNaN(data.plusDI[i])) plusData.push({ time: t, value: data.plusDI[i] });
      if (!isNaN(data.minusDI[i])) minusData.push({ time: t, value: data.minusDI[i] });
    }

    level25Ref.current?.setData(level25Data);
    adxRef.current?.setData(adxData);
    plusRef.current?.setData(plusData);
    minusRef.current?.setData(minusData);
  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-violet-400">ADX (14)</span>
          {currentADX !== undefined && <span className="text-[10px] sm:text-xs font-bold text-violet-400">{currentADX.toFixed(1)}</span>}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 text-[8px] sm:text-[9px]">
          <span className="text-success">+DI</span>
          <span className="text-destructive">-DI</span>
          <span className="text-muted-foreground">25 Trend</span>
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};

// ============ OBV Panel ============
interface OBVPanelProps {
  data: number[];
  timestamps: number[];
  height?: number;
  visibleRange?: VisibleLogicalRange | null;
}

export const OBVPanel: React.FC<OBVPanelProps> = ({ data, timestamps, height = 80, visibleRange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useMiniChart(containerRef, height, visibleRange);
  const seriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const zeroRef = useRef<ISeriesApi<'Line'> | null>(null);

  const currentVal = useMemo(() => {
    return data.length > 0 ? data[data.length - 1] : undefined;
  }, [data]);

  const lineColor = currentVal !== undefined && currentVal >= 0 ? '#14b8a6' : '#ef4444';

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (!seriesRef.current) {
      zeroRef.current = chart.addSeries(LineSeries, { color: 'rgba(255, 255, 255, 0.15)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      seriesRef.current = chart.addSeries(LineSeries, { color: '#14b8a6', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    }

    const points: { time: Time; value: number }[] = [];
    const zeroData: { time: Time; value: number }[] = [];

    for (let i = 0; i < data.length && i < timestamps.length; i++) {
      const t = toTime(timestamps[i]);
      zeroData.push({ time: t, value: 0 });
      if (!isNaN(data[i])) points.push({ time: t, value: data[i] });
    }

    zeroRef.current?.setData(zeroData);
    seriesRef.current?.setData(points);
  }, [data, timestamps, chartRef]);

  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-teal-400">OBV</span>
          {currentVal !== undefined && (
            <span className="text-[10px] sm:text-xs font-bold" style={{ color: lineColor }}>
              {currentVal.toFixed(0)}
            </span>
          )}
        </div>
      </div>
      <div ref={containerRef} style={{ height }} />
    </div>
  );
};
