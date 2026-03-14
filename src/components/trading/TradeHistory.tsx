import React, { useState, useMemo } from 'react';
import { TrendingUp, TrendingDown, Clock, ChevronDown, ChevronUp, BarChart3, Target, Percent, DollarSign, Wallet, Calendar, PieChart as PieChartIcon } from 'lucide-react';
import { useTrading, Trade } from '@/contexts/TradingContext';
import TradeDetailsDialog from './TradeDetailsDialog';
import { startOfDay, startOfWeek, startOfMonth, isAfter } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

type StatusFilter = 'all' | 'won' | 'lost' | 'refund';
type ModeFilter = 'all' | 'demo' | 'real';
type DateFilter = 'all' | 'today' | 'week' | 'month';

const TradeHistory: React.FC = () => {
  const { trades, getOpenTrades, getClosedTrades, isDemo } = useTrading();
  const [activeTab, setActiveTab] = useState<'open' | 'closed'>('open');
  const [expanded, setExpanded] = useState(true);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showStats, setShowStats] = useState(false);
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');

  const openTrades = getOpenTrades();
  const allClosedTrades = getClosedTrades();
  
  // Filter closed trades based on mode (demo/real)
  const modeFilteredTrades = useMemo(() => {
    if (modeFilter === 'all') return allClosedTrades;
    return allClosedTrades.filter(trade => 
      modeFilter === 'demo' ? trade.is_demo : !trade.is_demo
    );
  }, [allClosedTrades, modeFilter]);
  
  // Filter closed trades based on date range
  const closedTrades = useMemo(() => {
    if (dateFilter === 'all') return modeFilteredTrades;
    
    const now = new Date();
    let startDate: Date;
    
    switch (dateFilter) {
      case 'today':
        startDate = startOfDay(now);
        break;
      case 'week':
        startDate = startOfWeek(now, { weekStartsOn: 1 }); // Monday start
        break;
      case 'month':
        startDate = startOfMonth(now);
        break;
      default:
        return modeFilteredTrades;
    }
    
    return modeFilteredTrades.filter(trade => 
      isAfter(new Date(trade.created_at), startDate)
    );
  }, [modeFilteredTrades, dateFilter]);
  
  // Filter closed trades based on status filter
  const filteredClosedTrades = useMemo(() => {
    if (statusFilter === 'all') return closedTrades;
    return closedTrades.filter(trade => trade.status === statusFilter);
  }, [closedTrades, statusFilter]);
  
  const displayTrades = activeTab === 'open' ? openTrades : filteredClosedTrades;
  
  // Count for demo/real trades (use modeFilteredTrades for accurate count with date filter)
  const modeCounts = useMemo(() => ({
    demo: allClosedTrades.filter(t => t.is_demo).length,
    real: allClosedTrades.filter(t => !t.is_demo).length,
  }), [allClosedTrades]);
  
  // Count for date ranges (respects mode filter)
  const dateCounts = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const monthStart = startOfMonth(now);
    
    return {
      today: modeFilteredTrades.filter(t => isAfter(new Date(t.created_at), todayStart)).length,
      week: modeFilteredTrades.filter(t => isAfter(new Date(t.created_at), weekStart)).length,
      month: modeFilteredTrades.filter(t => isAfter(new Date(t.created_at), monthStart)).length,
    };
  }, [modeFilteredTrades]);
  
  // Count for each status
  const statusCounts = useMemo(() => ({
    won: closedTrades.filter(t => t.status === 'won').length,
    lost: closedTrades.filter(t => t.status === 'lost').length,
    refund: closedTrades.filter(t => t.status === 'refund').length,
  }), [closedTrades]);

  // Calculate trade statistics
  const tradeStats = useMemo(() => {
    const wonTrades = closedTrades.filter(t => t.status === 'won');
    const lostTrades = closedTrades.filter(t => t.status === 'lost');
    const refundTrades = closedTrades.filter(t => t.status === 'refund');
    
    const totalTrades = closedTrades.length;
    const winCount = wonTrades.length;
    const lossCount = lostTrades.length;
    const refundCount = refundTrades.length;
    
    // Win rate (excluding refunds)
    const validTrades = winCount + lossCount;
    const winRate = validTrades > 0 ? (winCount / validTrades) * 100 : 0;
    
    // Total profit from wins
    const totalProfit = wonTrades.reduce((sum, t) => sum + (t.profit || 0), 0);
    
    // Total loss (amounts lost)
    const totalLoss = lostTrades.reduce((sum, t) => sum + t.amount, 0);
    
    // Net P&L
    const netPnL = totalProfit - totalLoss;
    
    // Total volume traded
    const totalVolume = closedTrades.reduce((sum, t) => sum + t.amount, 0);
    
    // Average trade amount
    const avgTradeAmount = totalTrades > 0 ? totalVolume / totalTrades : 0;
    
    // Best winning trade
    const bestWin = wonTrades.length > 0 
      ? Math.max(...wonTrades.map(t => t.profit || 0)) 
      : 0;
    
    // Biggest loss
    const biggestLoss = lostTrades.length > 0 
      ? Math.max(...lostTrades.map(t => t.amount)) 
      : 0;

    return {
      totalTrades,
      winCount,
      lossCount,
      refundCount,
      winRate,
      totalProfit,
      totalLoss,
      netPnL,
      totalVolume,
      avgTradeAmount,
      bestWin,
      biggestLoss,
    };
  }, [closedTrades]);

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
            
            {/* Stats toggle button - only show when closed tab */}
            {activeTab === 'closed' && closedTrades.length > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); setShowStats(!showStats); }}
                className={`p-1.5 rounded-lg transition-all ${
                  showStats ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                }`}
                title="Toggle Statistics"
              >
                <BarChart3 className="w-4 h-4" />
              </button>
            )}
            
            {/* Collapse toggle - mobile only */}
            <button className="lg:hidden p-1">
              {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>
          </div>
        </div>

        {/* Statistics Panel - Only show when closed tab and stats toggled */}
        {activeTab === 'closed' && showStats && allClosedTrades.length > 0 && (
          <div className="px-4 pb-4 space-y-3">
            {/* Mode Filter for Stats */}
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Stats for:</span>
              <div className="flex gap-1">
                <button
                  onClick={() => setModeFilter('all')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    modeFilter === 'all' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All ({allClosedTrades.length})
                </button>
                <button
                  onClick={() => setModeFilter('demo')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    modeFilter === 'demo' 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20'
                  }`}
                >
                  Demo ({modeCounts.demo})
                </button>
                <button
                  onClick={() => setModeFilter('real')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    modeFilter === 'real' 
                      ? 'bg-orange-500 text-white' 
                      : 'bg-orange-500/10 text-orange-500 hover:bg-orange-500/20'
                  }`}
                >
                  Real ({modeCounts.real})
                </button>
              </div>
            </div>
            
            {/* Stats Grid with Pie Chart */}
            {closedTrades.length > 0 ? (
              <div className="space-y-3">
                {/* Pie Chart */}
                <div className="flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Won', value: tradeStats.winCount, color: 'hsl(var(--success))' },
                            { name: 'Lost', value: tradeStats.lossCount, color: 'hsl(var(--destructive))' },
                            ...(tradeStats.refundCount > 0 ? [{ name: 'Refund', value: tradeStats.refundCount, color: 'hsl(var(--warning))' }] : []),
                          ].filter(d => d.value > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={35}
                          outerRadius={55}
                          paddingAngle={3}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          {[
                            { name: 'Won', value: tradeStats.winCount, color: 'hsl(var(--success))' },
                            { name: 'Lost', value: tradeStats.lossCount, color: 'hsl(var(--destructive))' },
                            ...(tradeStats.refundCount > 0 ? [{ name: 'Refund', value: tradeStats.refundCount, color: 'hsl(var(--warning))' }] : []),
                          ].filter(d => d.value > 0).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="bg-background/95 border border-border rounded-lg px-2 py-1 text-xs shadow-lg">
                                  <span className="font-medium">{data.name}: </span>
                                  <span className="font-mono">{data.value} ({((data.value / tradeStats.totalTrades) * 100).toFixed(0)}%)</span>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Center Label */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-lg font-bold font-mono text-foreground">{tradeStats.totalTrades}</span>
                      <span className="text-[10px] text-muted-foreground">trades</span>
                    </div>
                  </div>
                  
                  {/* Legend */}
                  <div className="ml-4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-success" />
                      <span className="text-xs text-muted-foreground">Won</span>
                      <span className="text-xs font-bold font-mono text-success">{tradeStats.winCount}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-destructive" />
                      <span className="text-xs text-muted-foreground">Lost</span>
                      <span className="text-xs font-bold font-mono text-destructive">{tradeStats.lossCount}</span>
                    </div>
                    {tradeStats.refundCount > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-warning" />
                        <span className="text-xs text-muted-foreground">Refund</span>
                        <span className="text-xs font-bold font-mono text-warning">{tradeStats.refundCount}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {/* Win Rate */}
                  <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Target className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Win Rate</span>
                    </div>
                    <p className="text-lg font-bold font-mono text-primary">{tradeStats.winRate.toFixed(1)}%</p>
                    <p className="text-[10px] text-muted-foreground">{tradeStats.winCount}W / {tradeStats.lossCount}L</p>
                  </div>
                  
                  {/* Net P&L */}
                  <div className={`p-3 rounded-xl border ${
                    tradeStats.netPnL >= 0 
                      ? 'bg-success/10 border-success/20' 
                      : 'bg-destructive/10 border-destructive/20'
                  }`}>
                    <div className="flex items-center gap-1.5 mb-1">
                      <DollarSign className={`w-3.5 h-3.5 ${tradeStats.netPnL >= 0 ? 'text-success' : 'text-destructive'}`} />
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Net P&L</span>
                    </div>
                    <p className={`text-lg font-bold font-mono ${tradeStats.netPnL >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {tradeStats.netPnL >= 0 ? '+' : ''}${tradeStats.netPnL.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      +${tradeStats.totalProfit.toFixed(0)} / -${tradeStats.totalLoss.toFixed(0)}
                    </p>
                  </div>
                  
                  {/* Total Volume */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <BarChart3 className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Volume</span>
                    </div>
                    <p className="text-lg font-bold font-mono text-foreground">${tradeStats.totalVolume.toFixed(0)}</p>
                    <p className="text-[10px] text-muted-foreground">{tradeStats.totalTrades} trades</p>
                  </div>
                  
                  {/* Best Win / Biggest Loss */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Percent className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Best / Worst</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold font-mono text-success">+${tradeStats.bestWin.toFixed(0)}</span>
                      <span className="text-muted-foreground">/</span>
                      <span className="text-sm font-bold font-mono text-destructive">-${tradeStats.biggestLoss.toFixed(0)}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground">Avg: ${tradeStats.avgTradeAmount.toFixed(0)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                <p className="text-sm">No {modeFilter} trades found</p>
              </div>
            )}
          </div>
        )}
        {activeTab === 'closed' && allClosedTrades.length > 0 && (
          <div className="px-4 pb-3 space-y-2">
            {/* Date Range Filter */}
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setDateFilter('all')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    dateFilter === 'all' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All Time
                </button>
                <button
                  onClick={() => setDateFilter('today')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    dateFilter === 'today' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Today ({dateCounts.today})
                </button>
                <button
                  onClick={() => setDateFilter('week')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    dateFilter === 'week' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  This Week ({dateCounts.week})
                </button>
                <button
                  onClick={() => setDateFilter('month')}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                    dateFilter === 'month' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  This Month ({dateCounts.month})
                </button>
              </div>
            </div>
            
            {/* Status Filter */}
            <div className="flex flex-wrap gap-1.5">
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

const TradeRow = React.forwardRef<HTMLDivElement, { trade: Trade; onClick: () => void }>(({ trade, onClick }, ref) => {
  const { markets } = useTrading();
  const [countdown, setCountdown] = useState(0);
  const [isExpiring, setIsExpiring] = useState(false);
  const [currentPrice, setCurrentPrice] = useState(0);

  React.useEffect(() => {
    if (trade.status !== 'open') return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(trade.created_at).getTime()) / 1000;
      const remaining = Math.max(0, trade.expiry_time - elapsed);
      setCountdown(Math.ceil(remaining));
      setIsExpiring(remaining <= 5 && remaining > 0);
      
      // Update current price from markets
      const market = markets.find(m => m.symbol === trade.market_symbol);
      if (market) setCurrentPrice(market.current_price);
    }, 100);

    return () => clearInterval(interval);
  }, [trade, markets]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPointsDisplay = (diff: number, entryPrice: number) => {
    const absDiff = Math.abs(diff);
    if (entryPrice >= 100) return absDiff.toFixed(5);
    if (entryPrice >= 1) return absDiff.toFixed(5);
    return absDiff.toFixed(6);
  };

  const progress = trade.status === 'open' ? ((trade.expiry_time - countdown) / trade.expiry_time) * 100 : 100;

  // Live points for open trades
  const liveDiff = trade.status === 'open' && currentPrice > 0 ? currentPrice - trade.entry_price : null;
  const isWinning = liveDiff !== null && (
    (trade.direction === 'call' && liveDiff > 0) || 
    (trade.direction === 'put' && liveDiff < 0)
  );

  const renderStatusBadge = () => {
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
              {trade.status === 'open' && liveDiff !== null && (() => {
                const points = getPointsDisplay(liveDiff, trade.entry_price);
                const sign = liveDiff > 0 ? '+' : liveDiff < 0 ? '-' : '';
                return (
                  <span className={`ml-1 font-mono ${isWinning ? 'text-success' : 'text-destructive'}`}>
                    • {sign}{points} pts
                  </span>
                );
              })()}
              {trade.status !== 'open' && trade.exit_price != null && (() => {
                const diff = trade.exit_price - trade.entry_price;
                const points = getPointsDisplay(diff, trade.entry_price);
                const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';
                return <span className="ml-1 text-muted-foreground">• {sign}{points} pts</span>;
              })()}
            </p>
          </div>
        </div>

        <div className="text-right">
          {renderStatusBadge()}
        </div>
      </div>
    </div>
  );
});
TradeRow.displayName = 'TradeRow';

export default TradeHistory;
