import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import Sparkline from './Sparkline';

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  accent?: 'primary' | 'success' | 'destructive' | 'warning' | 'neutral';
  delta?: {
    value: number;
    suffix?: string;
    inverse?: boolean; // when true, negative = good
  };
  sparkline?: number[];
  className?: string;
  onClick?: () => void;
  loading?: boolean;
}

const ACCENT: Record<NonNullable<StatCardProps['accent']>, { icon: string; border: string; glow: string }> = {
  primary: {
    icon: 'bg-primary/10 border-primary/25 text-primary',
    border: 'hover:border-primary/40',
    glow: 'from-primary/8',
  },
  success: {
    icon: 'bg-success/10 border-success/25 text-success',
    border: 'hover:border-success/40',
    glow: 'from-success/8',
  },
  destructive: {
    icon: 'bg-destructive/10 border-destructive/25 text-destructive',
    border: 'hover:border-destructive/40',
    glow: 'from-destructive/8',
  },
  warning: {
    icon: 'bg-warning/10 border-warning/25 text-warning',
    border: 'hover:border-warning/40',
    glow: 'from-warning/8',
  },
  neutral: {
    icon: 'bg-muted/30 border-border/40 text-muted-foreground',
    border: 'hover:border-border/60',
    glow: 'from-muted/20',
  },
};

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'primary',
  delta,
  sparkline,
  className,
  onClick,
  loading,
}) => {
  const a = ACCENT[accent];

  const deltaPositive = delta
    ? delta.inverse
      ? delta.value < 0
      : delta.value > 0
    : false;
  const deltaNegative = delta
    ? delta.inverse
      ? delta.value > 0
      : delta.value < 0
    : false;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden rounded-lg border border-border/30 bg-card p-4 lg:p-5 text-left transition-colors w-full',
        a.border,
        onClick && 'cursor-pointer hover:bg-card/80',
        className,
      )}
    >
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-br to-transparent pointer-events-none opacity-70',
          a.glow,
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-2">
            {Icon && (
              <div
                className={cn(
                  'w-7 h-7 rounded-md border flex items-center justify-center shrink-0',
                  a.icon,
                )}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
            )}
            <span className="text-[10px] text-muted-foreground/70 font-semibold uppercase tracking-wider truncate">
              {label}
            </span>
          </div>

          <p className="text-xl lg:text-2xl font-bold font-mono text-foreground tabular-nums leading-none">
            {loading ? <span className="inline-block h-6 w-24 rounded bg-muted/30 animate-pulse" /> : value}
          </p>

          {(hint || delta) && (
            <div className="mt-2 flex items-center gap-2 text-[11px]">
              {delta && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 font-semibold font-mono tabular-nums',
                    deltaPositive && 'text-success',
                    deltaNegative && 'text-destructive',
                    !deltaPositive && !deltaNegative && 'text-muted-foreground',
                  )}
                >
                  {deltaPositive && <TrendingUp className="w-3 h-3" />}
                  {deltaNegative && <TrendingDown className="w-3 h-3" />}
                  {delta.value > 0 ? '+' : ''}
                  {delta.value.toFixed(2)}
                  {delta.suffix ?? '%'}
                </span>
              )}
              {hint && <span className="text-muted-foreground/70 truncate">{hint}</span>}
            </div>
          )}
        </div>

        {sparkline && sparkline.length > 1 && (
          <div className="shrink-0">
            <Sparkline data={sparkline} width={72} height={32} />
          </div>
        )}
      </div>
    </Wrapper>
  );
};

export default StatCard;
