import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TrendingUp, TrendingDown, X, ArrowUp, ArrowDown, Copy, Check } from 'lucide-react';
import { Trade } from '@/contexts/TradingContext';
import { toast } from 'sonner';

interface TradeDetailsDialogProps {
  trade: Trade | null;
  open: boolean;
  onClose: () => void;
}

const TradeDetailsDialog: React.FC<TradeDetailsDialogProps> = ({ trade, open, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  if (!trade) return null;

  const isWin = trade.status === 'won';
  const isLoss = trade.status === 'lost';
  const isOpen = trade.status === 'open';
  const isRefund = trade.status === 'refund';

  // Calculate duration
  const startTime = new Date(trade.created_at);
  const endTime = trade.closed_at ? new Date(trade.closed_at) : new Date();
  const durationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
  const hours = Math.floor(durationSeconds / 3600);
  const minutes = Math.floor((durationSeconds % 3600) / 60);
  const seconds = durationSeconds % 60;
  const durationFormatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  // Calculate result
  const resultAmount = isWin 
    ? (trade.amount + (trade.profit || 0)) 
    : isLoss 
      ? -trade.amount 
      : isRefund
        ? trade.amount
        : 0;

  // Calculate price difference in points based on asset type
  const priceDiff = trade.exit_price 
    ? trade.exit_price - trade.entry_price // Keep sign for direction
    : 0;
  
  // Determine point multiplier based on asset type and price
  // Points should represent meaningful price movements
  const getPointMultiplier = (symbol: string, entryPrice: number) => {
    // Very high-value assets like BTC ($10,000+) - 1 point = $1
    if (entryPrice >= 10000) {
      return 1;
    }
    // High-value assets like ETH, Gold ($1000-$10000) - 1 point = $0.1
    if (entryPrice >= 1000) {
      return 10;
    }
    // Medium-value assets ($100-$1000) - 1 point = $0.01
    if (entryPrice >= 100) {
      return 100;
    }
    // Forex pairs and low-value assets ($1-$100) - 1 point = $0.0001 (pip)
    if (entryPrice >= 1) {
      return 10000;
    }
    // Very low value pairs (< $1) - 1 point = $0.00001 (pipette)
    return 100000;
  };
  
  const pointMultiplier = getPointMultiplier(trade.market_symbol, trade.entry_price);
  const pointsDiff = Math.abs(Math.round(priceDiff * pointMultiplier));
  
  // Determine if the price moved in favor of the trade
  const priceMovedUp = priceDiff > 0;
  const isCall = trade.direction === 'call';
  const tradedInFavor = isCall ? priceMovedUp : !priceMovedUp;

  const formatPrice = (price: number) => {
    return price >= 1000 ? price.toFixed(2) : price.toFixed(5);
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(',', '');
  };

  const copyTradeId = () => {
    navigator.clipboard.writeText(trade.id);
    setCopied(true);
    toast.success('Trade ID copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Generate realistic chart path based on actual trade data
  const generateChartPath = () => {
    const entryY = 50; // Entry always at middle
    
    // Calculate exit Y based on actual price movement
    // Map price difference to Y position (inverted: up = lower Y)
    const maxYMove = 35; // Maximum Y movement from center
    
    let exitY: number;
    if (isRefund || Math.abs(priceDiff) < 0.0001) {
      exitY = 50; // Same level for refund
    } else if (tradedInFavor) {
      // Trade won - exit should be above entry for CALL, below for PUT (visually winning)
      exitY = isCall ? 25 : 75;
    } else {
      // Trade lost - exit should be below entry for CALL, above for PUT (visually losing)
      exitY = isCall ? 75 : 25;
    }
    
    // Generate intermediate points that trend toward the exit
    const numPoints = 6;
    const points: { x: number; y: number }[] = [];
    
    points.push({ x: 20, y: entryY }); // Start at entry
    
    for (let i = 1; i < numPoints - 1; i++) {
      const progress = i / (numPoints - 1);
      const x = 20 + (360 * progress);
      
      // Create natural movement that trends toward exit with some noise
      const baseY = entryY + (exitY - entryY) * progress;
      const noise = (Math.sin(i * 2.5) * 12) * (1 - progress * 0.7); // Less noise near end
      const y = Math.max(15, Math.min(85, baseY + noise));
      
      points.push({ x, y });
    }
    
    points.push({ x: 380, y: exitY }); // End at exit
    
    // Create smooth curve through points
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpx = (prev.x + curr.x) / 2;
      path += ` Q ${cpx} ${prev.y}, ${curr.x} ${curr.y}`;
    }
    
    return path;
  };
  
  // Calculate exit Y for the exit point circle
  const getExitY = () => {
    if (isRefund) return 50;
    if (isWin) return isCall ? 25 : 75;
    if (isLoss) return isCall ? 75 : 25;
    return 50;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 bg-card border-border/50 rounded-2xl max-h-[90vh] flex flex-col [&>button.absolute]:hidden">
        {/* Header - Sticky */}
        <div className="p-4 border-b border-border/30 flex-shrink-0 sticky top-0 bg-card z-10 rounded-t-2xl">
          <div className="flex items-center justify-between mb-3">
            <DialogTitle className="text-lg font-bold text-foreground">Trade ID</DialogTitle>
            <button 
              onClick={onClose}
              className="p-2.5 rounded-xl bg-secondary/80 hover:bg-secondary transition-colors active:scale-95"
            >
              <X className="w-6 h-6 text-foreground" />
            </button>
          </div>
          
          {/* Trade ID with copy */}
          <button 
            onClick={copyTradeId}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <span className="font-mono text-xs truncate max-w-[280px]">{trade.id}</span>
            {copied ? (
              <Check className="w-4 h-4 text-success flex-shrink-0" />
            ) : (
              <Copy className="w-4 h-4 flex-shrink-0" />
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
        {/* Trade Info */}
        <div className="px-4 py-3 flex items-center justify-between">
          {/* Asset & Direction */}
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
            }`}>
              {trade.direction === 'call' ? (
                <TrendingUp className="w-5 h-5 text-success" />
              ) : (
                <TrendingDown className="w-5 h-5 text-destructive" />
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className={`p-1 rounded ${trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'}`}>
                {trade.direction === 'call' ? (
                  <ArrowUp className="w-4 h-4 text-success" />
                ) : (
                  <ArrowDown className="w-4 h-4 text-destructive" />
                )}
              </div>
              <span className="font-bold text-foreground">{trade.amount} $</span>
            </div>
          </div>

          {/* Market Symbol */}
          <div className="text-right">
            <span className="text-sm font-semibold text-muted-foreground">{trade.market_symbol}</span>
          </div>
        </div>

        {/* Duration & Result */}
        <div className="px-4 py-2 flex items-center gap-6">
          <div>
            <span className="text-xs text-muted-foreground">Duration: </span>
            <span className="font-mono font-semibold text-foreground">{durationFormatted}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Result: </span>
            <span className={`font-mono font-bold ${
              isWin ? 'text-success' : isLoss ? 'text-destructive' : isRefund ? 'text-warning' : 'text-primary'
            }`}>
              {isWin ? '+' : isRefund ? '+' : ''}{resultAmount.toFixed(2)} $
            </span>
          </div>
        </div>

        {/* Mini Chart */}
        <div className="px-4 py-4 relative">
          <div className="bg-secondary/30 rounded-xl p-4 h-40 relative overflow-hidden">
            {/* Entry Price Label */}
            <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
              <div className={`px-2 py-1 rounded text-xs font-bold ${
                trade.direction === 'call' ? 'bg-success text-white' : 'bg-destructive text-white'
              }`}>
                {trade.amount} $
              </div>
            </div>

            {/* Chart Line */}
            <svg 
              viewBox="0 0 400 100" 
              className="w-full h-full"
              preserveAspectRatio="none"
            >
              {/* Grid lines */}
              <line x1="100" y1="0" x2="100" y2="100" stroke="currentColor" strokeOpacity="0.1" />
              <line x1="200" y1="0" x2="200" y2="100" stroke="currentColor" strokeOpacity="0.1" />
              <line x1="300" y1="0" x2="300" y2="100" stroke="currentColor" strokeOpacity="0.1" />
              
              {/* Entry/Exit line (horizontal baseline at entry) */}
              <line 
                x1="20" 
                y1="50" 
                x2="380" 
                y2="50" 
                stroke={isWin ? 'hsl(var(--success))' : isLoss ? 'hsl(var(--destructive))' : isRefund ? 'hsl(var(--warning))' : 'hsl(var(--primary))'}
                strokeWidth="1"
                strokeDasharray="4"
              />
              
              {/* Price line */}
              <path 
                d={generateChartPath()}
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
                className="drop-shadow-lg"
              />
              
              {/* Entry point */}
              <circle cx="20" cy="50" r="4" fill="hsl(var(--primary))" />
              
              {/* Exit point */}
              {trade.closed_at && (
                <circle 
                  cx="380" 
                  cy={getExitY()} 
                  r="4" 
                  fill={isWin ? 'hsl(var(--success))' : isRefund ? 'hsl(var(--warning))' : 'hsl(var(--destructive))'}
                />
              )}
            </svg>
          </div>
        </div>

        {/* Opening & Closing Quotes */}
        <div className="px-4 py-3 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Opening quote:</p>
            <p className="font-mono font-bold text-foreground">{formatPrice(trade.entry_price)}</p>
            <p className="text-[10px] text-muted-foreground">{formatDateTime(startTime)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Closing quote:</p>
            <p className="font-mono font-bold text-foreground">
              {trade.exit_price ? formatPrice(trade.exit_price) : '—'}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {trade.closed_at ? formatDateTime(new Date(trade.closed_at)) : '—'}
            </p>
          </div>
        </div>

        {/* Difference */}
        <div className="px-4 py-3 border-t border-border/30">
          <p className="text-xs text-muted-foreground mb-1">Difference:</p>
          <p className={`font-mono font-bold ${
            isWin ? 'text-success' : isLoss ? 'text-destructive' : isRefund ? 'text-warning' : 'text-foreground'
          }`}>
            {pointsDiff} points
          </p>
        </div>

        {/* Status Badge */}
        <div className="px-4 pb-4">
          <div className={`w-full py-3 rounded-xl text-center font-bold text-sm ${
            isWin 
              ? 'bg-success/20 text-success border border-success/30' 
              : isLoss 
                ? 'bg-destructive/20 text-destructive border border-destructive/30'
                : isRefund
                  ? 'bg-warning/20 text-warning border border-warning/30'
                  : 'bg-primary/20 text-primary border border-primary/30'
          }`}>
            {isWin ? '🎉 TRADE WON' : isLoss ? '❌ TRADE LOST' : isRefund ? '🔄 TRADE REFUNDED' : '⏳ TRADE IN PROGRESS'}
          </div>
        </div>
        </div> {/* End scrollable content */}
      </DialogContent>
    </Dialog>
  );
};

export default TradeDetailsDialog;
