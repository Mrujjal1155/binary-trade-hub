import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Clock, CheckCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { Trade } from '@/types/trading';

const TradeHistory: React.FC = () => {
  const { trades, getOpenTrades, getClosedTrades } = useTrading();
  const [activeTab, setActiveTab] = useState<'open' | 'closed'>('open');
  const [expanded, setExpanded] = useState(true);

  const openTrades = getOpenTrades();
  const closedTrades = getClosedTrades();
  const displayTrades = activeTab === 'open' ? openTrades : closedTrades;

  return (
    <div className="glass-card overflow-hidden">
      {/* Header - Collapsible on mobile */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer lg:cursor-default"
        onClick={() => setExpanded(!expanded)}
      >
        <h3 className="text-base lg:text-lg font-semibold text-foreground">Trade History</h3>
        
        <div className="flex items-center gap-2">
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary/50">
            <button
              onClick={(e) => { e.stopPropagation(); setActiveTab('open'); }}
              className={`px-2 lg:px-3 py-1 lg:py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1 touch-target ${
                activeTab === 'open' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span className="hidden sm:inline">Open</span>
              <span className="text-[10px]">({openTrades.length})</span>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setActiveTab('closed'); }}
              className={`px-2 lg:px-3 py-1 lg:py-1.5 rounded-md text-xs font-medium transition-all touch-target ${
                activeTab === 'closed' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
              }`}
            >
              <span className="hidden sm:inline">Closed</span>
              <span className="sm:hidden">Done</span>
              <span className="text-[10px] ml-1">({closedTrades.length})</span>
            </button>
          </div>
          
          {/* Collapse toggle - mobile only */}
          <button className="lg:hidden p-1">
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </button>
        </div>
      </div>

      {/* Trades List */}
      <div className={`transition-all duration-300 ${expanded ? 'max-h-[400px]' : 'max-h-0'} overflow-hidden`}>
        <div className="px-4 pb-4 space-y-2 max-h-[350px] overflow-y-auto">
          {displayTrades.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No {activeTab} trades</p>
              <p className="text-xs mt-1">Your trades will appear here</p>
            </div>
          ) : (
            displayTrades.map((trade) => (
              <TradeRow key={trade.id} trade={trade} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const TradeRow: React.FC<{ trade: Trade }> = ({ trade }) => {
  const [countdown, setCountdown] = useState(0);

  React.useEffect(() => {
    if (trade.status !== 'open') return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(trade.createdAt).getTime()) / 1000;
      const remaining = Math.max(0, trade.expiryTime - elapsed);
      setCountdown(Math.ceil(remaining));
    }, 100);

    return () => clearInterval(interval);
  }, [trade]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = trade.status === 'open' ? ((trade.expiryTime - countdown) / trade.expiryTime) * 100 : 100;

  return (
    <div className={`p-3 rounded-xl border transition-all relative overflow-hidden ${
      trade.status === 'open' 
        ? 'bg-secondary/30 border-primary/30' 
        : trade.status === 'won'
          ? 'bg-success/5 border-success/30'
          : 'bg-destructive/5 border-destructive/30'
    }`}>
      {/* Progress bar for open trades */}
      {trade.status === 'open' && (
        <div 
          className="absolute bottom-0 left-0 h-1 bg-primary/50 transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
          }`}>
            {trade.direction === 'call' 
              ? <TrendingUp className="w-5 h-5 text-success" />
              : <TrendingDown className="w-5 h-5 text-destructive" />
            }
          </div>
          <div>
            <p className="font-medium text-sm text-foreground">{trade.marketSymbol}</p>
            <p className="text-xs text-muted-foreground">
              ${trade.amount} • {trade.direction.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="text-right">
          {trade.status === 'open' ? (
            <div className="flex flex-col items-end">
              <span className={`text-lg font-mono font-bold text-primary ${countdown <= 5 ? 'countdown-animation text-destructive' : ''}`}>
                {formatCountdown(countdown)}
              </span>
              <span className="text-[10px] text-muted-foreground">remaining</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {trade.status === 'won' ? (
                <>
                  <CheckCircle className="w-5 h-5 text-success" />
                  <span className="font-bold text-success">+${trade.profit?.toFixed(2)}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-destructive" />
                  <span className="font-bold text-destructive">-${trade.amount.toFixed(2)}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TradeHistory;
