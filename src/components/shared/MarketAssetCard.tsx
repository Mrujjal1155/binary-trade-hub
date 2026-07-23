import React from 'react';
import { Star, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import Sparkline from './Sparkline';

export interface MarketAssetCardProps {
  symbol: string;
  name?: string;
  price: number | string;
  change?: number; // percentage
  changeAbs?: number;
  iconUrl?: string;
  iconFallback?: string;
  category?: string; // Crypto, Forex, OTC, Stock
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  sparkline?: number[];
  onClick?: () => void;
  className?: string;
  layout?: 'row' | 'card';
  quote?: string; // e.g. USDT
}

const formatPrice = (p: number | string) => {
  if (typeof p === 'string') return p;
  if (p >= 1000) return p.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
};

const MarketAssetCard: React.FC<MarketAssetCardProps> = ({
  symbol,
  name,
  price,
  change,
  changeAbs,
  iconUrl,
  iconFallback,
  category,
  isFavorite,
  onToggleFavorite,
  sparkline,
  onClick,
  className,
  layout = 'row',
  quote,
}) => {
  const isUp = typeof change === 'number' && change > 0;
  const isDown = typeof change === 'number' && change < 0;
  const changeColor = isUp ? 'text-success' : isDown ? 'text-destructive' : 'text-muted-foreground';

  const fallback = iconFallback ?? symbol.slice(0, 2).toUpperCase();

  const Icon = (
    <div className="w-9 h-9 rounded-lg border border-border/30 bg-muted/20 flex items-center justify-center shrink-0 overflow-hidden">
      {iconUrl ? (
        <img
          src={iconUrl}
          alt={symbol}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          loading="lazy"
        />
      ) : (
        <span className="text-[10px] font-bold text-muted-foreground">{fallback}</span>
      )}
    </div>
  );

  const StarBtn = onToggleFavorite && (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggleFavorite();
      }}
      className="p-1 rounded hover:bg-muted/30 transition-colors shrink-0"
      aria-label={isFavorite ? 'Unfavorite' : 'Favorite'}
    >
      <Star
        className={cn(
          'w-3.5 h-3.5 transition-colors',
          isFavorite ? 'fill-primary text-primary' : 'text-muted-foreground/60',
        )}
      />
    </button>
  );

  if (layout === 'card') {
    return (
      <button
        onClick={onClick}
        className={cn(
          'group relative w-full text-left overflow-hidden rounded-lg border border-border/30 bg-card p-3 lg:p-4 hover:border-primary/40 hover:bg-card/80 transition-colors',
          className,
        )}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {Icon}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-bold text-sm text-foreground truncate">{symbol}</p>
                {quote && <span className="text-[10px] text-muted-foreground/70 font-mono">/{quote}</span>}
              </div>
              {(name || category) && (
                <p className="text-[10px] text-muted-foreground/70 truncate uppercase tracking-wider">
                  {name || category}
                </p>
              )}
            </div>
          </div>
          {StarBtn}
        </div>

        {sparkline && sparkline.length > 1 && (
          <div className="mb-3 -mx-1">
            <Sparkline data={sparkline} width={220} height={36} className="w-full" />
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          <p className="text-base lg:text-lg font-bold font-mono tabular-nums text-foreground">
            {formatPrice(price)}
          </p>
          {typeof change === 'number' && (
            <span className={cn('inline-flex items-center gap-0.5 text-xs font-semibold font-mono tabular-nums', changeColor)}>
              {isUp && <TrendingUp className="w-3 h-3" />}
              {isDown && <TrendingDown className="w-3 h-3" />}
              {change > 0 ? '+' : ''}
              {change.toFixed(2)}%
            </span>
          )}
        </div>
      </button>
    );
  }

  // row layout
  return (
    <button
      onClick={onClick}
      className={cn(
        'group w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-muted/15 transition-colors text-left',
        className,
      )}
    >
      {Icon}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-sm text-foreground truncate">{symbol}</p>
          {quote && <span className="text-[10px] text-muted-foreground/70 font-mono">/{quote}</span>}
          {category && (
            <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-muted/40 text-muted-foreground uppercase tracking-wider">
              {category}
            </span>
          )}
        </div>
        {name && <p className="text-[11px] text-muted-foreground/70 truncate">{name}</p>}
      </div>

      {sparkline && sparkline.length > 1 && (
        <div className="hidden sm:block shrink-0">
          <Sparkline data={sparkline} width={72} height={24} />
        </div>
      )}

      <div className="text-right shrink-0 min-w-[80px]">
        <p className="text-sm font-bold font-mono tabular-nums text-foreground">
          {formatPrice(price)}
        </p>
        {typeof change === 'number' && (
          <p className={cn('text-[11px] font-semibold font-mono tabular-nums', changeColor)}>
            {change > 0 ? '+' : ''}
            {change.toFixed(2)}%
            {typeof changeAbs === 'number' && (
              <span className="text-muted-foreground/60 ml-1">
                ({changeAbs > 0 ? '+' : ''}
                {changeAbs.toFixed(2)})
              </span>
            )}
          </p>
        )}
      </div>

      {StarBtn}
    </button>
  );
};

export default MarketAssetCard;
