import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { Trade } from '@/types/trading';

const TradeHistory: React.FC = () => {
  const { trades, getOpenTrades, getClosedTrades } = useTrading();
  const [activeTab, setActiveTab] = useState<'open' | 'closed'>('open');

  const openTrades = getOpenTrades();
  const closedTrades = getClosedTrades();
  const displayTrades = activeTab === 'open' ? openTrades : closedTrades;

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Trade History</h3>
        
        {/* Tabs */}
        <div className="flex items-center gap-2 p-1 rounded-lg bg-secondary/50">
          <button
            onClick={() => setActiveTab('open')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
              activeTab === 'open' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Clock className="w-4 h-4" />
            Open ({openTrades.length})
          </button>
          <button
            onClick={() => setActiveTab('closed')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              activeTab === 'closed' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Closed ({closedTrades.length})
          </button>
        </div>
      </div>

      {/* Trades List */}
      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {displayTrades.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No {activeTab} trades</p>
          </div>
        ) : (
          displayTrades.map((trade) => (
            <TradeRow key={trade.id} trade={trade} />
          ))
        )}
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

  return (
    <div className={`p-3 rounded-lg border transition-all ${
      trade.status === 'open' 
        ? 'bg-secondary/30 border-primary/30 animate-pulse' 
        : trade.status === 'won'
          ? 'bg-success/10 border-success/30'
          : 'bg-destructive/10 border-destructive/30'
    }`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
          }`}>
            {trade.direction === 'call' 
              ? <TrendingUp className="w-4 h-4 text-success" />
              : <TrendingDown className="w-4 h-4 text-destructive" />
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
              <span className="text-sm font-mono text-primary">{formatCountdown(countdown)}</span>
              <span className="text-xs text-muted-foreground">remaining</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {trade.status === 'won' ? (
                <>
                  <CheckCircle className="w-4 h-4 text-success" />
                  <span className="font-semibold text-success">+${trade.profit?.toFixed(2)}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-destructive" />
                  <span className="font-semibold text-destructive">-${trade.amount.toFixed(2)}</span>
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
