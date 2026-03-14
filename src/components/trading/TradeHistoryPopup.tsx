import React, { useState, useMemo } from 'react';
import { Eye, Clock, TrendingUp, TrendingDown, X, RefreshCw, BarChart3, Wallet, Target, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTrading, Trade } from '@/contexts/TradingContext';
import TradeDetailsDialog from './TradeDetailsDialog';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DrawerClose,
} from '@/components/ui/drawer';

interface TradeHistoryPopupProps {
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
  hideButton?: boolean;
}

const TradeHistoryPopup: React.FC<TradeHistoryPopupProps> = ({ 
  externalOpen, 
  onExternalOpenChange,
  hideButton = false 
}) => {
  const { trades, getOpenTrades, getClosedTrades, isDemo } = useTrading();
  const navigate = useNavigate();
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [internalOpen, setInternalOpen] = useState(false);
  
  // Use external control if provided, otherwise internal
  const drawerOpen = externalOpen !== undefined ? externalOpen : internalOpen;
  const setDrawerOpen = onExternalOpenChange || setInternalOpen;

  const openTrades = getOpenTrades();
  const closedTrades = getClosedTrades().slice(0, 10); // Last 10 closed trades
  const allClosedTrades = getClosedTrades();
  
  // Calculate summary stats
  const summaryStats = useMemo(() => {
    const wonTrades = allClosedTrades.filter(t => t.status === 'won');
    const lostTrades = allClosedTrades.filter(t => t.status === 'lost');
    const refundTrades = allClosedTrades.filter(t => t.status === 'refund');
    
    // Win rate excludes refunds
    const totalDecided = wonTrades.length + lostTrades.length;
    const winRate = totalDecided > 0 ? (wonTrades.length / totalDecided) * 100 : 0;
    
    // Net P/L calculation
    const totalProfit = wonTrades.reduce((sum, t) => sum + (t.profit || 0), 0);
    const totalLoss = lostTrades.reduce((sum, t) => sum + t.amount, 0);
    const netPL = totalProfit - totalLoss;
    
    // Total volume
    const totalVolume = allClosedTrades.reduce((sum, t) => sum + t.amount, 0);
    
    return {
      totalTrades: allClosedTrades.length,
      wonTrades: wonTrades.length,
      lostTrades: lostTrades.length,
      refundTrades: refundTrades.length,
      winRate,
      netPL,
      totalVolume
    };
  }, [allClosedTrades]);

  const handleTradeClick = (trade: Trade) => {
    setSelectedTrade(trade);
    setDialogOpen(true);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const formatPrice = (price: number) => {
    return price >= 1000 ? price.toFixed(2) : price.toFixed(5);
  };

  // Calculate remaining time for open trades
  const getRemainingTime = (trade: Trade) => {
    const createdAt = new Date(trade.created_at).getTime();
    const expiryAt = createdAt + (trade.expiry_time * 1000);
    const now = Date.now();
    const remaining = Math.max(0, Math.ceil((expiryAt - now) / 1000));
    return remaining;
  };

  return (
    <>
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        {!hideButton && (
          <DrawerTrigger asChild>
            <button className="relative flex items-center gap-1.5 px-3 py-2 rounded-full bg-secondary/80 backdrop-blur-sm border border-border/50 text-sm font-medium text-foreground hover:bg-secondary transition-all">
              <Eye className="w-4 h-4" />
              <span>Trades</span>
              {openTrades.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 flex items-center justify-center px-1 rounded-full bg-warning text-warning-foreground text-xs font-bold animate-pulse">
                  {openTrades.length}
                </span>
              )}
            </button>
          </DrawerTrigger>
        )}
        
        <DrawerContent className="max-h-[90vh] sm:max-h-[85vh]">
          <DrawerHeader className="border-b border-border pb-2 sm:pb-3 px-3 sm:px-4">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-base sm:text-lg font-bold">Trade History</DrawerTitle>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setDrawerOpen(false); navigate('/top'); }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-bold hover:bg-amber-500/20 transition-all"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Leaderboard</span>
                </button>
                <DrawerClose asChild>
                  <button className="p-1.5 sm:p-2 rounded-full hover:bg-secondary/50 transition-colors touch-manipulation">
                    <X className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                  </button>
                </DrawerClose>
              </div>
            </div>
          </DrawerHeader>
          
          <div className="overflow-y-auto max-h-[75vh] sm:max-h-[70vh] px-3 sm:px-4 pb-6 overscroll-contain">
            {/* Summary Stats Panel - Mobile Optimized */}
            {allClosedTrades.length > 0 && (
              <div className="mb-3 sm:mb-4 mt-2 p-2.5 sm:p-3 rounded-xl bg-secondary/50 border border-border/50">
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {/* Win Rate */}
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-0.5 sm:gap-1 mb-0.5 sm:mb-1">
                      <Target className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-primary" />
                      <span className="text-[9px] sm:text-[10px] text-muted-foreground">Win Rate</span>
                    </div>
                    <p className={`text-base sm:text-lg font-bold ${
                      summaryStats.winRate >= 50 ? 'text-success' : 'text-destructive'
                    }`}>
                      {summaryStats.winRate.toFixed(0)}%
                    </p>
                    <p className="text-[9px] sm:text-[10px] text-muted-foreground">
                      {summaryStats.wonTrades}W / {summaryStats.lostTrades}L
                    </p>
                  </div>
                  
                  {/* Net P/L */}
                  <div className="text-center border-x border-border/50 px-1">
                    <div className="flex items-center justify-center gap-0.5 sm:gap-1 mb-0.5 sm:mb-1">
                      <Wallet className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-primary" />
                      <span className="text-[9px] sm:text-[10px] text-muted-foreground">P/L</span>
                    </div>
                    <p className={`text-base sm:text-lg font-bold ${
                      summaryStats.netPL >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {summaryStats.netPL >= 0 ? '+' : ''}{summaryStats.netPL.toFixed(0)}$
                    </p>
                    <p className="text-[9px] sm:text-[10px] text-muted-foreground">
                      {summaryStats.totalTrades} trades
                    </p>
                  </div>
                  
                  {/* Volume */}
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-0.5 sm:gap-1 mb-0.5 sm:mb-1">
                      <BarChart3 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-primary" />
                      <span className="text-[9px] sm:text-[10px] text-muted-foreground">Volume</span>
                    </div>
                    <p className="text-base sm:text-lg font-bold text-foreground">
                      ${summaryStats.totalVolume.toFixed(0)}
                    </p>
                    <p className="text-[9px] sm:text-[10px] text-muted-foreground">
                      {summaryStats.refundTrades > 0 ? `${summaryStats.refundTrades} ref` : 'total'}
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Running Trades Section */}
            {openTrades.length > 0 && (
              <div className="mb-3 sm:mb-4">
                <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3 mt-1 sm:mt-2">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-warning animate-pulse" />
                  <h4 className="text-xs sm:text-sm font-semibold text-foreground">Running ({openTrades.length})</h4>
                </div>
                
                <div className="space-y-1.5 sm:space-y-2">
                  {openTrades.map((trade) => {
                    const remaining = getRemainingTime(trade);
                    return (
                      <div
                        key={trade.id}
                        onClick={() => handleTradeClick(trade)}
                        className="p-2.5 sm:p-3 rounded-xl bg-warning/10 border border-warning/30 cursor-pointer hover:bg-warning/20 transition-all active:scale-[0.99] touch-manipulation"
                      >
                        <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                              trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                            }`}>
                              {trade.direction === 'call' ? (
                                <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-success" />
                              ) : (
                                <TrendingDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-destructive" />
                              )}
                            </div>
                            <span className="font-semibold text-xs sm:text-sm">{trade.market_symbol}</span>
                            <span className={`text-[10px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded ${
                              trade.direction === 'call' 
                                ? 'bg-success/20 text-success' 
                                : 'bg-destructive/20 text-destructive'
                            }`}>
                              {trade.direction.toUpperCase()}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 sm:gap-1.5 text-warning">
                            <RefreshCw className="w-2.5 h-2.5 sm:w-3 sm:h-3 animate-spin" />
                            <span className="text-[10px] sm:text-xs font-mono font-bold">{remaining}s</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between text-[10px] sm:text-xs">
                          <div className="space-y-0.5">
                            <p className="text-muted-foreground">Amount: <span className="text-foreground font-mono">${trade.amount}</span></p>
                            <p className="text-muted-foreground">Entry: <span className="text-foreground font-mono">${formatPrice(trade.entry_price)}</span></p>
                          </div>
                          <div className="text-right">
                            <span className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full ${
                              trade.is_demo ? 'bg-blue-500/20 text-blue-400' : 'bg-orange-500/20 text-orange-400'
                            }`}>
                              {trade.is_demo ? 'DEMO' : 'LIVE'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Closed Trades Section */}
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3 mt-1 sm:mt-2">
                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-muted-foreground" />
                <h4 className="text-xs sm:text-sm font-semibold text-foreground">Recent Closed ({closedTrades.length})</h4>
              </div>
              
              {closedTrades.length === 0 ? (
                <div className="text-center py-6 sm:py-8 text-muted-foreground text-xs sm:text-sm">
                  No closed trades yet
                </div>
              ) : (
                <div className="space-y-1.5 sm:space-y-2">
                  {closedTrades.map((trade) => (
                    <div
                      key={trade.id}
                      onClick={() => handleTradeClick(trade)}
                      className={`p-2.5 sm:p-3 rounded-xl cursor-pointer transition-all active:scale-[0.99] touch-manipulation ${
                        trade.status === 'won' 
                          ? 'bg-success/10 border border-success/30 hover:bg-success/20' 
                          : trade.status === 'lost'
                          ? 'bg-destructive/10 border border-destructive/30 hover:bg-destructive/20'
                          : 'bg-warning/10 border border-warning/30 hover:bg-warning/20'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                            trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                          }`}>
                            {trade.direction === 'call' ? (
                              <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-success" />
                            ) : (
                              <TrendingDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-destructive" />
                            )}
                          </div>
                          <span className="font-semibold text-xs sm:text-sm">{trade.market_symbol}</span>
                        </div>
                        
                        <div className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold ${
                          trade.status === 'won' 
                            ? 'bg-success/20 text-success' 
                            : trade.status === 'lost'
                            ? 'bg-destructive/20 text-destructive'
                            : 'bg-warning/20 text-warning'
                        }`}>
                          {trade.status === 'won' && `+$${(trade.profit || 0).toFixed(0)}`}
                          {trade.status === 'lost' && `-$${trade.amount.toFixed(0)}`}
                          {trade.status === 'refund' && 'REFUND'}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between text-[10px] sm:text-xs">
                        <div className="space-y-0.5">
                          <p className="text-muted-foreground">
                            Entry: <span className="text-foreground font-mono">${formatPrice(trade.entry_price)}</span>
                          </p>
                          <p className="text-muted-foreground">
                            Exit: <span className="text-foreground font-mono">${formatPrice(trade.exit_price || 0)}</span>
                          </p>
                          {trade.exit_price != null && (() => {
                            const diff = trade.exit_price - trade.entry_price;
                            const absDiff = Math.abs(diff);
                            const points = trade.entry_price >= 100 ? absDiff.toFixed(5) : trade.entry_price >= 1 ? absDiff.toFixed(5) : absDiff.toFixed(6);
                            const sign = diff > 0 ? '+' : diff < 0 ? '-' : '';
                            return (
                              <p className="text-muted-foreground">
                                Points: <span className={`font-mono ${diff > 0 ? 'text-success' : diff < 0 ? 'text-destructive' : 'text-foreground'}`}>{sign}{points}</span>
                              </p>
                            );
                          })()}
                        </div>
                        <div className="text-right space-y-0.5">
                          <p className="text-muted-foreground font-mono text-[9px] sm:text-xs">{formatTime(trade.created_at)}</p>
                          <span className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full ${
                            trade.is_demo ? 'bg-blue-500/20 text-blue-400' : 'bg-orange-500/20 text-orange-400'
                          }`}>
                            {trade.is_demo ? 'D' : 'L'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      
      {/* Trade Details Dialog */}
      <TradeDetailsDialog
        trade={selectedTrade}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
};

export default TradeHistoryPopup;
