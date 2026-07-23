import React, { useId } from 'react';
import { cn } from '@/lib/utils';

export interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: boolean;
  strokeWidth?: number;
  className?: string;
  /**
   * When 'auto', color follows first/last direction (success up, destructive down).
   * When 'primary' or a custom stroke prop is passed, that wins.
   */
  trend?: 'auto' | 'up' | 'down' | 'flat';
  ariaLabel?: string;
}

/**
 * Lightweight zero-dependency SVG sparkline.
 * Uses HSL design tokens via currentColor for perfect theming.
 */
const Sparkline: React.FC<SparklineProps> = ({
  data,
  width = 96,
  height = 28,
  stroke,
  fill = true,
  strokeWidth = 1.5,
  className,
  trend = 'auto',
  ariaLabel = 'sparkline',
}) => {
  const id = useId();

  if (!data || data.length < 2) {
    return (
      <div
        className={cn('inline-block text-muted-foreground/40', className)}
        style={{ width, height }}
        aria-label={ariaLabel}
      />
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);

  const points = data.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - min) / range) * height;
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');

  const areaPath = `${linePath} L${width.toFixed(2)},${height} L0,${height} Z`;

  const resolvedTrend =
    trend === 'auto'
      ? data[data.length - 1] > data[0]
        ? 'up'
        : data[data.length - 1] < data[0]
          ? 'down'
          : 'flat'
      : trend;

  const colorClass =
    resolvedTrend === 'up'
      ? 'text-success'
      : resolvedTrend === 'down'
        ? 'text-destructive'
        : 'text-muted-foreground';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('overflow-visible', !stroke && colorClass, className)}
      role="img"
      aria-label={ariaLabel}
    >
      {fill && (
        <defs>
          <linearGradient id={`spark-fill-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
      )}
      {fill && <path d={areaPath} fill={`url(#spark-fill-${id})`} />}
      <path
        d={linePath}
        fill="none"
        stroke={stroke ?? 'currentColor'}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
};

export default Sparkline;
