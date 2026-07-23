import React from 'react';
import { LucideIcon, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BalanceCardAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'ghost';
  icon?: LucideIcon;
}

export interface BalanceCardProps {
  label: string;
  amount: number | string;
  currency?: string; // 'USD' default
  tag?: string; // e.g. "Tradable · Withdrawable" | "Practice"
  icon?: LucideIcon;
  accent?: 'primary' | 'muted' | 'success';
  hideable?: boolean;
  hidden?: boolean;
  onToggleHidden?: () => void;
  actions?: BalanceCardAction[];
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ACCENT = {
  primary: {
    border: 'border-primary/20 hover:border-primary/40',
    glow: 'from-primary/10',
    chip: 'bg-primary/15 text-primary',
    value: 'text-foreground',
  },
  success: {
    border: 'border-success/20 hover:border-success/40',
    glow: 'from-success/10',
    chip: 'bg-success/15 text-success',
    value: 'text-foreground',
  },
  muted: {
    border: 'border-border/30 hover:border-border/50',
    glow: 'from-muted/20',
    chip: 'bg-muted/40 text-muted-foreground',
    value: 'text-muted-foreground',
  },
} as const;

const SIZE = {
  sm: { pad: 'p-3 lg:p-4', value: 'text-lg lg:text-xl' },
  md: { pad: 'p-4 lg:p-5', value: 'text-2xl lg:text-3xl' },
  lg: { pad: 'p-5 lg:p-6', value: 'text-3xl lg:text-4xl' },
};

const formatAmount = (v: number | string, currency = 'USD') => {
  if (typeof v === 'string') return v;
  const symbol = currency === 'USD' ? '$' : '';
  return `${symbol}${v.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const BalanceCard: React.FC<BalanceCardProps> = ({
  label,
  amount,
  currency = 'USD',
  tag,
  icon: Icon,
  accent = 'primary',
  hideable,
  hidden,
  onToggleHidden,
  actions,
  className,
  size = 'md',
}) => {
  const a = ACCENT[accent];
  const s = SIZE[size];
  const display = hidden ? '••••••' : formatAmount(amount, currency);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border bg-card transition-colors',
        a.border,
        s.pad,
        className,
      )}
    >
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-br via-transparent to-transparent pointer-events-none',
          a.glow,
        )}
      />
      <div className="relative">
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && (
              <Icon className={cn('w-3.5 h-3.5 shrink-0', accent === 'muted' ? 'text-muted-foreground' : 'text-primary')} />
            )}
            <span className="text-[10px] text-muted-foreground/70 font-semibold uppercase tracking-wider truncate">
              {label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider', a.chip)}>
              {currency}
            </span>
            {hideable && (
              <button
                type="button"
                onClick={onToggleHidden}
                className="p-1 rounded hover:bg-muted/30 transition-colors text-muted-foreground/70 hover:text-foreground"
                aria-label={hidden ? 'Show balance' : 'Hide balance'}
              >
                {hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>

        <p className={cn('font-bold font-mono tabular-nums leading-none', s.value, a.value)}>
          {display}
        </p>

        {tag && (
          <p className="text-[10px] text-muted-foreground/60 mt-2 uppercase tracking-wider">
            {tag}
          </p>
        )}

        {actions && actions.length > 0 && (
          <div className="mt-4 flex items-center gap-2">
            {actions.map((action) => {
              const AIcon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={action.onClick}
                  className={cn(
                    'flex-1 inline-flex items-center justify-center gap-1.5 h-8 rounded-md text-xs font-semibold transition-colors',
                    action.variant === 'primary'
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'bg-muted/30 text-foreground hover:bg-muted/50 border border-border/30',
                  )}
                >
                  {AIcon && <AIcon className="w-3.5 h-3.5" />}
                  {action.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BalanceCard;
