import React, { useState, useMemo } from 'react';
import { TrendingUp, TrendingDown, Clock, ChevronDown, ChevronUp, Filter } from 'lucide-react';
import { useTrading, Trade } from '@/contexts/TradingContext';
import TradeDetailsDialog from './TradeDetailsDialog';

type StatusFilter = 'all' | 'won' | 'lost' | 'refund';

const TradeHistory: React.FC = () => {
  const { trades, getOpenTrades, getClosedTrades } = useTrading();
  const [activeTab, setActiveTab] = useState<'open' | 'closed'>('open');
  const [expanded, setExpanded] = useState(true);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const openTrades = getOpenTrades();
  const closedTrades = getClosedTrades();
  
  // Filter closed trades based on status filter
  const filteredClosedTrades = useMemo(() => {
    if (statusFilter === 'all') return closedTrades;
    return closedTrades.filter(trade => trade.status === statusFilter);
  }, [closedTrades, statusFilter]);
  
  const displayTrades = activeTab === 'open' ? openTrades : filteredClosedTrades;
  
  // Count for each status
  const statusCounts = useMemo(() => ({
    won: closedTrades.filter(t => t.status === 'won').length,
    lost: closedTrades.filter(t => t.status === 'lost').length,
    refund: closedTrades.filter(t => t.status === 'refund').length,
  }), [closedTrades]);

  const handleTradeClick = (trade: Trade) => {
    setSelectedTrade(trade);
    setDialogOpen(true);
  };

  return (
    <>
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

        {/* Status Filter Pills - Only show when closed tab is active */}
        {activeTab === 'closed' && closedTrades.length > 0 && (
          <div className="px-4 pb-3 flex flex-wrap gap-1.5">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                statusFilter === 'all' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              All ({closedTrades.length})
            </button>
            <button
              onClick={() => setStatusFilter('won')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                statusFilter === 'won' 
                  ? 'bg-success text-white' 
                  : 'bg-success/10 text-success hover:bg-success/20'
              }`}
            >
              Won ({statusCounts.won})
            </button>
            <button
              onClick={() => setStatusFilter('lost')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                statusFilter === 'lost' 
                  ? 'bg-destructive text-white' 
                  : 'bg-destructive/10 text-destructive hover:bg-destructive/20'
              }`}
            >
              Lost ({statusCounts.lost})
            </button>
            {statusCounts.refund > 0 && (
              <button
                onClick={() => setStatusFilter('refund')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                  statusFilter === 'refund' 
                    ? 'bg-warning text-white' 
                    : 'bg-warning/10 text-warning hover:bg-warning/20'
                }`}
              >
                Refund ({statusCounts.refund})
              </button>
            )}
          </div>
        )}

        {/* Trades List */}
        <div className={`transition-all duration-300 ${expanded ? 'max-h-[400px]' : 'max-h-0'} overflow-hidden`}>
          <div className="px-4 pb-4 space-y-2 max-h-[350px] overflow-y-auto">
            {displayTrades.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">
                  {activeTab === 'open' 
                    ? 'No open trades' 
                    : statusFilter === 'all' 
                      ? 'No closed trades' 
                      : `No ${statusFilter} trades`
                  }
                </p>
                <p className="text-xs mt-1">Your trades will appear here</p>
              </div>
            ) : (
              displayTrades.map((trade) => (
                <TradeRow 
                  key={trade.id} 
                  trade={trade} 
                  onClick={() => handleTradeClick(trade)}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Trade Details Dialog */}
      <TradeDetailsDialog 
        trade={selectedTrade} 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)} 
      />
    </>
  );
};

const TradeRow: React.FC<{ trade: Trade; onClick: () => void }> = ({ trade, onClick }) => {
  const [countdown, setCountdown] = useState(0);
  const [isExpiring, setIsExpiring] = useState(false);

  React.useEffect(() => {
    if (trade.status !== 'open') return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(trade.created_at).getTime()) / 1000;
      const remaining = Math.max(0, trade.expiry_time - elapsed);
      setCountdown(Math.ceil(remaining));
      setIsExpiring(remaining <= 5 && remaining > 0);
    }, 100);

    return () => clearInterval(interval);
  }, [trade]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = trade.status === 'open' ? ((trade.expiry_time - countdown) / trade.expiry_time) * 100 : 100;

  // Status badge component
  const StatusBadge = () => {
    if (trade.status === 'open') {
      return (
        <div className="flex flex-col items-end">
          <span className={`text-lg font-mono font-bold ${isExpiring ? 'text-destructive animate-pulse' : 'text-primary'}`}>
            {formatCountdown(countdown)}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {countdown === 0 ? 'Closing...' : 'remaining'}
          </span>
        </div>
      );
    }

    if (trade.status === 'won') {
      return (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-success/20">
            <span className="text-xs font-bold text-success">WIN</span>
          </div>
          <span className="font-bold font-mono text-success">+${trade.profit?.toFixed(2)}</span>
        </div>
      );
    }

    if (trade.status === 'refund') {
      return (
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-warning/20">
            <span className="text-xs font-bold text-warning">REFUND</span>
          </div>
          <span className="font-bold font-mono text-warning">+${trade.amount.toFixed(2)}</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-destructive/20">
          <span className="text-xs font-bold text-destructive">LOSS</span>
        </div>
        <span className="font-bold font-mono text-destructive">-${trade.amount.toFixed(2)}</span>
      </div>
    );
  };

  return (
    <div 
      onClick={onClick}
      className={`p-3 rounded-xl border transition-all relative overflow-hidden cursor-pointer hover:scale-[1.01] active:scale-[0.99] ${
        trade.status === 'open' 
          ? isExpiring 
            ? 'bg-destructive/10 border-destructive/30 animate-pulse'
            : 'bg-secondary/30 border-primary/30' 
          : trade.status === 'won'
            ? 'bg-success/5 border-success/30 hover:bg-success/10'
            : trade.status === 'refund'
              ? 'bg-warning/5 border-warning/30 hover:bg-warning/10'
              : 'bg-destructive/5 border-destructive/30 hover:bg-destructive/10'
      }`}
    >
      {/* Progress bar for open trades */}
      {trade.status === 'open' && (
        <div 
          className={`absolute bottom-0 left-0 h-1 transition-all duration-100 ${
            isExpiring ? 'bg-destructive' : 'bg-primary/50'
          }`}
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
            <p className="font-medium text-sm text-foreground">{trade.market_symbol}</p>
            <p className="text-xs text-muted-foreground">
              ${trade.amount} • {trade.direction.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="text-right">
          <StatusBadge />
        </div>
      </div>
    </div>
  );
};

export default TradeHistory;
