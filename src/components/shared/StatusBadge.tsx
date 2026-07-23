import React from 'react';
import { CheckCircle, Clock, XCircle, AlertTriangle, Loader2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatusVariant =
  | 'success'
  | 'pending'
  | 'error'
  | 'warning'
  | 'info'
  | 'processing'
  | 'neutral';

export interface StatusBadgeProps {
  variant?: StatusVariant;
  status?: string;
  label?: string;
  size?: 'sm' | 'md';
  icon?: boolean;
  className?: string;
}

const STATUS_MAP: Record<string, StatusVariant> = {
  approved: 'success',
  completed: 'success',
  success: 'success',
  active: 'success',
  verified: 'success',
  paid: 'success',
  won: 'success',

  pending: 'pending',
  waiting: 'pending',
  submitted: 'pending',

  rejected: 'error',
  failed: 'error',
  error: 'error',
  cancelled: 'error',
  canceled: 'error',
  blocked: 'error',
  lost: 'error',

  warning: 'warning',
  expired: 'warning',
  review: 'warning',

  processing: 'processing',
  loading: 'processing',
};

const STYLES: Record<StatusVariant, string> = {
  success: 'bg-success/10 border-success/25 text-success',
  pending: 'bg-warning/10 border-warning/25 text-warning',
  error: 'bg-destructive/10 border-destructive/25 text-destructive',
  warning: 'bg-warning/10 border-warning/25 text-warning',
  info: 'bg-primary/10 border-primary/25 text-primary',
  processing: 'bg-primary/10 border-primary/25 text-primary',
  neutral: 'bg-muted/30 border-border/40 text-muted-foreground',
};

const ICONS: Record<StatusVariant, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle,
  pending: Clock,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
  processing: Loader2,
  neutral: Info,
};

const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant,
  status,
  label,
  size = 'sm',
  icon = true,
  className,
}) => {
  const resolved: StatusVariant =
    variant ?? (status ? STATUS_MAP[status.toLowerCase()] ?? 'neutral' : 'neutral');
  const Icon = ICONS[resolved];
  const text = label ?? status ?? resolved;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border font-semibold uppercase tracking-wider',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        STYLES[resolved],
        className,
      )}
    >
      {icon && (
        <Icon
          className={cn(
            size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5',
            resolved === 'processing' && 'animate-spin',
          )}
        />
      )}
      {text}
    </span>
  );
};

export default StatusBadge;
