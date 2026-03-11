import React, { useState, useEffect } from 'react';
import { useTrading } from '@/contexts/TradingContext';
import { Link } from 'react-router-dom';
import { Clock, ArrowUpRight, ArrowDownRight, ChevronRight, BarChart3 } from 'lucide-react';
import CurrencyIcon from '@/components/CurrencyIcon';

const CountdownTimer: React.FC<{ createdAt: string; expiryTime: number }> = ({ createdAt, expiryTime }) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const update = () => {
      const created = new Date(createdAt).getTime();
      const expiresAt = created + expiryTime * 1000;
      const now = Date.now();
      const diff = Math.max(0, expiresAt - now);
      const seconds = Math.floor(diff / 1000);
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      setTimeLeft(mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [createdAt, expiryTime]);

  return (
    <span className="text-[10px] lg:text-xs font-mono text-amber-400 tabular-nums">{timeLeft}</span>
  );
};

const OpenTradesPreview: React.FC = () => {
  const { getOpenTrades } = useTrading();
  const openTrades = getOpenTrades();

  if (openTrades.length === 0) {
    return (
      <div className="rounded-2xl border border-border/15 bg-card/40 backdrop-blur-sm p-4 lg:p-6">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-muted-foreground/40" />
          <h3 className="text-sm lg:text-base font-semibold text-foreground">Active Trades</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-muted/20 flex items-center justify-center mb-3">
            <BarChart3 className="w-6 h-6 text-muted-foreground/20" />
          </div>
          <p className="text-sm text-muted-foreground mb-1">No active trades</p>
          <p className="text-[11px] text-muted-foreground/50">Your open positions will appear here</p>
        </div>
      </div>
    );
  }

  const displayTrades = openTrades.slice(0, 3);

  return (
    <div className="rounded-2xl border border-border/15 bg-card/40 backdrop-blur-sm p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="text-sm lg:text-base font-semibold text-foreground">
            Active Trades
            <span className="ml-1.5 text-[10px] font-normal text-muted-foreground/60">({openTrades.length})</span>
          </h3>
        </div>
        <Link to="/trades" className="text-[11px] text-primary font-medium flex items-center gap-0.5 no-underline hover:underline">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="space-y-2">
        {displayTrades.map((trade) => (
          <div
            key={trade.id}
            className="flex items-center gap-2.5 p-2.5 rounded-xl bg-background/30 border border-border/10 transition-all hover:bg-muted/15"
          >
            <CurrencyIcon symbol={trade.market_symbol} size="sm" />
            
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">{trade.market_symbol}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded ${
                  trade.direction === 'call' 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15' 
                    : 'bg-red-500/10 text-red-400 border border-red-500/15'
                }`}>
                  {trade.direction === 'call' ? (
                    <><ArrowUpRight className="w-2.5 h-2.5" /> UP</>
                  ) : (
                    <><ArrowDownRight className="w-2.5 h-2.5" /> DOWN</>
                  )}
                </span>
                <span className="text-[9px] text-muted-foreground/60">${trade.amount}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/8 border border-amber-500/15">
                <Clock className="w-3 h-3 text-amber-400" />
                <CountdownTimer createdAt={trade.created_at} expiryTime={trade.expiry_time} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OpenTradesPreview;
