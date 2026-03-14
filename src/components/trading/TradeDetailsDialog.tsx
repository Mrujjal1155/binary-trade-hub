import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { TrendingUp, TrendingDown, X, ArrowUp, ArrowDown, Copy, Check, PartyPopper, XCircle, RefreshCw, Clock } from 'lucide-react';
import { Trade, useTrading } from '@/contexts/TradingContext';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/use-mobile';

interface TradeDetailsDialogProps {
  trade: Trade | null;
  open: boolean;
  onClose: () => void;
}

interface PriceTick {
  time: number;
  price: number;
}

const LiveMiniChart: React.FC<{ trade: Trade; currentPrice: number; onTicksUpdate?: (ticks: PriceTick[]) => void }> = ({ trade, currentPrice, onTicksUpdate }) => {
  const [ticks, setTicks] = useState<PriceTick[]>([]);
  const ticksRef = useRef<PriceTick[]>([]);
  const isOpen = trade.status === 'open';

  // Collect price ticks
  useEffect(() => {
    if (!isOpen || !currentPrice || currentPrice <= 0) return;

    const tick: PriceTick = { time: Date.now(), price: currentPrice };
    ticksRef.current = [...ticksRef.current, tick].slice(-120);
    setTicks([...ticksRef.current]);
    onTicksUpdate?.(ticksRef.current);
  }, [currentPrice, isOpen]);

  // Reset ticks when trade changes
  useEffect(() => {
    ticksRef.current = [{ time: Date.now(), price: trade.entry_price }];
    setTicks([...ticksRef.current]);
  }, [trade.id, trade.entry_price]);

  const entryPrice = trade.entry_price;
  const isCall = trade.direction === 'call';

  // For closed trades, use the static chart
  if (!isOpen || ticks.length < 2) {
    return <StaticMiniChart trade={trade} />;
  }

  // Calculate chart bounds
  const prices = ticks.map(t => t.price);
  const allPrices = [...prices, entryPrice];
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const priceRange = maxPrice - minPrice || entryPrice * 0.001;
  const padding = priceRange * 0.15;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const totalRange = chartMax - chartMin;

  const priceToY = (p: number) => {
    return 95 - ((p - chartMin) / totalRange) * 85;
  };

  const entryY = priceToY(entryPrice);
  const lastPrice = ticks[ticks.length - 1].price;
  const lastY = priceToY(lastPrice);

  // Build path
  const pointSpacing = 400 / Math.max(ticks.length - 1, 1);
  let path = '';
  ticks.forEach((tick, i) => {
    const x = 10 + i * pointSpacing;
    const y = priceToY(tick.price);
    if (i === 0) {
      path += `M ${x} ${y}`;
    } else {
      const prevX = 10 + (i - 1) * pointSpacing;
      const cpx = (prevX + x) / 2;
      path += ` Q ${cpx} ${priceToY(ticks[i - 1].price)}, ${x} ${y}`;
    }
  });

  const lastX = 10 + (ticks.length - 1) * pointSpacing;
  const aboveEntry = lastPrice >= entryPrice;
  const lineColor = (isCall && aboveEntry) || (!isCall && !aboveEntry) 
    ? 'hsl(var(--success))' 
    : 'hsl(var(--destructive))';

  return (
    <div className="bg-secondary/30 rounded-xl p-4 h-40 relative overflow-hidden">
      <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
        <div className={`px-2 py-1 rounded text-xs font-bold ${
          trade.direction === 'call' ? 'bg-success text-white' : 'bg-destructive text-white'
        }`}>
          {trade.amount} $
        </div>
      </div>
      <svg viewBox="0 0 400 100" className="w-full h-full" preserveAspectRatio="none">
        {/* Grid lines */}
        <line x1="100" y1="0" x2="100" y2="100" stroke="currentColor" strokeOpacity="0.1" />
        <line x1="200" y1="0" x2="200" y2="100" stroke="currentColor" strokeOpacity="0.1" />
        <line x1="300" y1="0" x2="300" y2="100" stroke="currentColor" strokeOpacity="0.1" />
        {/* Entry price line */}
        <line x1="10" y1={entryY} x2="390" y2={entryY}
          stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="4" opacity="0.6" />
        {/* Price line */}
        <path d={path} fill="none" stroke={lineColor} strokeWidth="2.5" className="drop-shadow-lg" />
        {/* Entry dot */}
        <circle cx="10" cy={entryY} r="4" fill="hsl(var(--primary))" />
        {/* Current price dot (pulsing) */}
        <circle cx={lastX} cy={lastY} r="4" fill={lineColor}>
          <animate attributeName="r" values="3;5;3" dur="1s" repeatCount="indefinite" />
        </circle>
      </svg>
    </div>
  );
};

const StaticMiniChart: React.FC<{ trade: Trade; savedTicks?: PriceTick[] }> = ({ trade, savedTicks }) => {
  const isWin = trade.status === 'won';
  const isLoss = trade.status === 'lost';
  const isRefund = trade.status === 'refund';
  const isCall = trade.direction === 'call';
  const entryPrice = trade.entry_price;

  const lineColor = isWin ? 'hsl(var(--success))' : isLoss ? 'hsl(var(--destructive))' : isRefund ? 'hsl(var(--warning))' : 'hsl(var(--primary))';

  // Use real ticks if available
  if (savedTicks && savedTicks.length >= 2) {
    const prices = savedTicks.map(t => t.price);
    const allPrices = [...prices, entryPrice];
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    const priceRange = maxPrice - minPrice || entryPrice * 0.001;
    const padding = priceRange * 0.15;
    const chartMin = minPrice - padding;
    const chartMax = maxPrice + padding;
    const totalRange = chartMax - chartMin;

    const priceToY = (p: number) => 95 - ((p - chartMin) / totalRange) * 85;
    const entryY = priceToY(entryPrice);
    const pointSpacing = 360 / Math.max(savedTicks.length - 1, 1);

    let path = '';
    savedTicks.forEach((tick, i) => {
      const x = 20 + i * pointSpacing;
      const y = priceToY(tick.price);
      if (i === 0) {
        path += `M ${x} ${y}`;
      } else {
        const prevX = 20 + (i - 1) * pointSpacing;
        const cpx = (prevX + x) / 2;
        path += ` Q ${cpx} ${priceToY(savedTicks[i - 1].price)}, ${x} ${y}`;
      }
    });

    const lastTick = savedTicks[savedTicks.length - 1];
    const lastX = 20 + (savedTicks.length - 1) * pointSpacing;
    const lastY = priceToY(lastTick.price);

    return (
      <div className="bg-secondary/30 rounded-xl p-4 h-40 relative overflow-hidden">
        <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
          <div className={`px-2 py-1 rounded text-xs font-bold ${
            isCall ? 'bg-success text-white' : 'bg-destructive text-white'
          }`}>
            {trade.amount} $
          </div>
        </div>
        <svg viewBox="0 0 400 100" className="w-full h-full" preserveAspectRatio="none">
          <line x1="100" y1="0" x2="100" y2="100" stroke="currentColor" strokeOpacity="0.1" />
          <line x1="200" y1="0" x2="200" y2="100" stroke="currentColor" strokeOpacity="0.1" />
          <line x1="300" y1="0" x2="300" y2="100" stroke="currentColor" strokeOpacity="0.1" />
          <line x1="20" y1={entryY} x2="380" y2={entryY}
            stroke={lineColor} strokeWidth="1" strokeDasharray="4" opacity="0.6" />
          <path d={path} fill="none" stroke={lineColor} strokeWidth="2.5" className="drop-shadow-lg" />
          <circle cx="20" cy={priceToY(savedTicks[0].price)} r="4" fill="hsl(var(--primary))" />
          <circle cx={lastX} cy={lastY} r="4" fill={lineColor} />
        </svg>
      </div>
    );
  }

  // Fallback: generate realistic chart using actual entry/exit prices
  const exitPrice = trade.exit_price || entryPrice;
  const priceDiff = exitPrice - entryPrice;
  const absDiff = Math.abs(priceDiff);
  const volatility = Math.max(absDiff * 2, entryPrice * 0.0005);

  // Use trade id as seed for consistent randomness
  const seed = trade.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const seededRandom = (i: number) => {
    const x = Math.sin(seed * 9301 + i * 49297) * 49297;
    return x - Math.floor(x);
  };

  // Generate realistic price path with random walk
  const numPoints = 20;
  const fakeTicks: PriceTick[] = [];
  let price = entryPrice;
  
  for (let i = 0; i <= numPoints; i++) {
    const progress = i / numPoints;
    // Drift toward exit price
    const remaining = numPoints - i;
    const drift = remaining > 0 ? (exitPrice - price) / remaining * 0.3 : 0;
    // Random noise
    const noise = (seededRandom(i) - 0.5) * volatility;
    
    if (i === 0) {
      price = entryPrice;
    } else if (i === numPoints) {
      price = exitPrice;
    } else {
      price = price + drift + noise;
      // Occasional sharp moves for realism
      if (seededRandom(i + 100) > 0.85) {
        price += (seededRandom(i + 200) - 0.5) * volatility * 2;
      }
    }
    fakeTicks.push({ time: Date.now() - (numPoints - i) * 1000, price });
  }

  // Render using same logic as real ticks
  const prices = fakeTicks.map(t => t.price);
  const allPrices = [...prices, entryPrice];
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const priceRange = maxPrice - minPrice || entryPrice * 0.001;
  const padding = priceRange * 0.15;
  const chartMin = minPrice - padding;
  const chartMax = maxPrice + padding;
  const totalRange = chartMax - chartMin;

  const priceToY = (p: number) => 95 - ((p - chartMin) / totalRange) * 85;
  const entryY = priceToY(entryPrice);
  const exitY = priceToY(exitPrice);
  const pointSpacing = 360 / Math.max(fakeTicks.length - 1, 1);

  let path = '';
  fakeTicks.forEach((tick, i) => {
    const x = 20 + i * pointSpacing;
    const y = priceToY(tick.price);
    if (i === 0) {
      path += `M ${x} ${y}`;
    } else {
      const prevX = 20 + (i - 1) * pointSpacing;
      const cpx = (prevX + x) / 2;
      path += ` Q ${cpx} ${priceToY(fakeTicks[i - 1].price)}, ${x} ${y}`;
    }
  });

  const lastX = 20 + (fakeTicks.length - 1) * pointSpacing;

  return (
    <div className="bg-secondary/30 rounded-xl p-4 h-40 relative overflow-hidden">
      <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
        <div className={`px-2 py-1 rounded text-xs font-bold ${
          isCall ? 'bg-success text-white' : 'bg-destructive text-white'
        }`}>
          {trade.amount} $
        </div>
      </div>
      <svg viewBox="0 0 400 100" className="w-full h-full" preserveAspectRatio="none">
        <line x1="100" y1="0" x2="100" y2="100" stroke="currentColor" strokeOpacity="0.1" />
        <line x1="200" y1="0" x2="200" y2="100" stroke="currentColor" strokeOpacity="0.1" />
        <line x1="300" y1="0" x2="300" y2="100" stroke="currentColor" strokeOpacity="0.1" />
        <line x1="20" y1={entryY} x2="380" y2={entryY}
          stroke={lineColor} strokeWidth="1" strokeDasharray="4" opacity="0.6" />
        <path d={path} fill="none" stroke={lineColor} strokeWidth="2.5" className="drop-shadow-lg" />
        <circle cx="20" cy={priceToY(entryPrice)} r="4" fill="hsl(var(--primary))" />
        {trade.closed_at && (
          <circle cx={lastX} cy={exitY} r="4" fill={lineColor} />
        )}
      </svg>
    </div>
  );
};

const TradeDetailsContent: React.FC<{ trade: Trade; onClose: () => void }> = ({ trade: tradeProp, onClose }) => {
  const [copied, setCopied] = React.useState(false);
  const [savedTicks, setSavedTicks] = useState<PriceTick[]>([]);
  const { markets, trades } = useTrading();

  // Always use the latest version of the trade from context
  const trade = trades.find(t => t.id === tradeProp.id) || tradeProp;

  const isWin = trade.status === 'won';
  const isLoss = trade.status === 'lost';
  const isOpen = trade.status === 'open';
  const isRefund = trade.status === 'refund';

  // Get current market price for live chart
  const currentMarket = markets.find(m => m.symbol === trade.market_symbol);
  const currentPrice = currentMarket?.current_price || 0;

  const startTime = new Date(trade.created_at);
  const [now, setNow] = useState(Date.now());

  // Update timer every second for open trades
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const endTime = trade.closed_at ? new Date(trade.closed_at) : new Date(now);
  const durationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
  const hours = Math.floor(durationSeconds / 3600);
  const minutes = Math.floor((durationSeconds % 3600) / 60);
  const seconds = durationSeconds % 60;
  const durationFormatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  // Remaining time for open trades
  const expiryEndTime = startTime.getTime() + trade.expiry_time * 1000;
  const remainingMs = isOpen ? Math.max(0, expiryEndTime - now) : 0;
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const remH = Math.floor(remainingSeconds / 3600);
  const remM = Math.floor((remainingSeconds % 3600) / 60);
  const remS = remainingSeconds % 60;
  const remainingFormatted = `${remH.toString().padStart(2, '0')}:${remM.toString().padStart(2, '0')}:${remS.toString().padStart(2, '0')}`;
  const remainingPercent = isOpen ? Math.max(0, Math.min(100, (remainingMs / (trade.expiry_time * 1000)) * 100)) : 0;
  const resultAmount = isWin 
    ? (trade.amount + (trade.profit || 0)) 
    : isLoss 
      ? -trade.amount 
      : isRefund
        ? trade.amount
        : 0;

  const displayExitPrice = isOpen ? currentPrice : trade.exit_price;
  const priceDiff = displayExitPrice ? displayExitPrice - trade.entry_price : 0;
  
  // Calculate points as raw price difference with enough precision to show actual difference
  const getPointsDisplay = (diff: number, entryPrice: number) => {
    const absDiff = Math.abs(diff);
    // Always show enough decimals to capture the actual difference
    if (entryPrice >= 100) return absDiff.toFixed(5);
    if (entryPrice >= 1) return absDiff.toFixed(5);
    return absDiff.toFixed(6);
  };
  
  const pointsDisplay = getPointsDisplay(priceDiff, trade.entry_price);

  const formatPrice = (price: number) => {
    return price >= 1000 ? price.toFixed(2) : price.toFixed(5);
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-GB', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).replace(',', '');
  };

  const copyTradeId = () => {
    navigator.clipboard.writeText(trade.id);
    setCopied(true);
    toast.success('Trade ID copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Live P&L for open trades
  const livePnL = isOpen && currentPrice > 0
    ? (trade.direction === 'call' 
        ? (currentPrice > trade.entry_price ? trade.amount * (currentMarket?.profit_percentage || 85) / 100 : -trade.amount)
        : (currentPrice < trade.entry_price ? trade.amount * (currentMarket?.profit_percentage || 85) / 100 : -trade.amount))
    : resultAmount;

  return (
    <>
      {/* Header */}
      <div className="p-4 border-b border-border/30 flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <span className="text-lg font-bold text-foreground">Trade ID</span>
          <button 
            onClick={onClose}
            className="p-2.5 rounded-xl bg-secondary/80 hover:bg-secondary transition-colors active:scale-95"
          >
            <X className="w-6 h-6 text-foreground" />
          </button>
        </div>
        <button 
          onClick={copyTradeId}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <span className="font-mono text-xs truncate max-w-[280px]">{trade.id}</span>
          {copied ? <Check className="w-4 h-4 text-success flex-shrink-0" /> : <Copy className="w-4 h-4 flex-shrink-0" />}
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="overflow-y-auto flex-1 min-h-0 pb-6">
        {/* Trade Info */}
        <div className="px-4 py-3 flex items-center justify-between">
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
                {trade.direction === 'call' ? <ArrowUp className="w-4 h-4 text-success" /> : <ArrowDown className="w-4 h-4 text-destructive" />}
              </div>
              <span className="font-bold text-foreground">{trade.amount} $</span>
            </div>
          </div>
          <span className="text-sm font-semibold text-muted-foreground">{trade.market_symbol}</span>
        </div>

        {/* Duration, Expiry & Result */}
        <div className="px-4 py-2 flex items-center gap-4 flex-wrap">
          <div>
            <span className="text-xs text-muted-foreground">Expiry: </span>
            <span className="font-mono font-semibold text-foreground">
              {trade.expiry_time >= 3600 
                ? `${Math.floor(trade.expiry_time / 3600)}h ${Math.floor((trade.expiry_time % 3600) / 60)}m`
                : trade.expiry_time >= 60 
                  ? `${Math.floor(trade.expiry_time / 60)}m ${trade.expiry_time % 60 > 0 ? `${trade.expiry_time % 60}s` : ''}`
                  : `${trade.expiry_time}s`
              }
            </span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Duration: </span>
            <span className="font-mono font-semibold text-foreground">{durationFormatted}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Result: </span>
            <span className={`font-mono font-bold ${
              isOpen 
                ? (livePnL >= 0 ? 'text-success' : 'text-destructive')
                : isWin ? 'text-success' : isLoss ? 'text-destructive' : isRefund ? 'text-warning' : 'text-primary'
            }`}>
              {isOpen 
                ? `${livePnL >= 0 ? '+' : ''}${livePnL.toFixed(2)} $`
                : `${isWin ? '+' : isRefund ? '+' : ''}${resultAmount.toFixed(2)} $`
              }
            </span>
          </div>
        </div>

        {/* Remaining Time Countdown */}
        {isOpen && (
          <div className="px-4 py-2">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary animate-pulse" />
                <span className="text-xs text-muted-foreground">Remaining:</span>
              </div>
              <span className={`font-mono font-bold text-sm ${remainingSeconds <= 5 ? 'text-destructive animate-pulse' : 'text-primary'}`}>
                {remainingFormatted}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ease-linear ${remainingSeconds <= 5 ? 'bg-destructive' : 'bg-primary'}`}
                style={{ width: `${remainingPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Mini Chart */}
        <div className="px-4 py-4 relative">
          {isOpen ? (
            <LiveMiniChart trade={trade} currentPrice={currentPrice} onTicksUpdate={setSavedTicks} />
          ) : (
            <StaticMiniChart trade={trade} savedTicks={savedTicks} />
          )}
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
            <p className={`font-mono font-bold ${isOpen && currentPrice > 0 ? (
              (trade.direction === 'call' ? currentPrice >= trade.entry_price : currentPrice <= trade.entry_price)
                ? 'text-success' : 'text-destructive'
            ) : 'text-foreground'}`}>
              {isOpen && currentPrice > 0 ? formatPrice(currentPrice) : trade.exit_price ? formatPrice(trade.exit_price) : '—'}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {isOpen ? 'Live' : trade.closed_at ? formatDateTime(new Date(trade.closed_at)) : '—'}
            </p>
          </div>
        </div>

        {/* Difference */}
        <div className="px-4 py-3 border-t border-border/30">
          <p className="text-xs text-muted-foreground mb-1">Difference:</p>
          <p className={`font-mono font-bold ${
            isOpen 
              ? (priceDiff !== 0 
                  ? ((trade.direction === 'call' ? priceDiff > 0 : priceDiff < 0) ? 'text-success' : 'text-destructive') 
                  : 'text-foreground')
              : isWin ? 'text-success' : isLoss ? 'text-destructive' : isRefund ? 'text-warning' : 'text-foreground'
          }`}>
            {pointsDisplay} points
          </p>
        </div>

        {/* Status Badge */}
        <div className="px-4 pb-24">
          <div className={`w-full py-3 rounded-xl text-center font-bold text-sm ${
            isWin 
              ? 'bg-success/20 text-success border border-success/30' 
              : isLoss 
                ? 'bg-destructive/20 text-destructive border border-destructive/30'
                : isRefund
                  ? 'bg-warning/20 text-warning border border-warning/30'
                  : 'bg-primary/20 text-primary border border-primary/30'
          }`}>
            {isWin ? <><PartyPopper className="w-4 h-4 inline mr-1" /> TRADE WON</> : isLoss ? <><XCircle className="w-4 h-4 inline mr-1" /> TRADE LOST</> : isRefund ? <><RefreshCw className="w-4 h-4 inline mr-1" /> TRADE REFUNDED</> : <><Clock className="w-4 h-4 inline mr-1 animate-spin" /> TRADE IN PROGRESS</>}
          </div>
        </div>
      </div>
    </>
  );
};

const TradeDetailsDialog: React.FC<TradeDetailsDialogProps> = ({ trade, open, onClose }) => {
  const isMobile = useIsMobile();

  if (!trade) return null;

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DrawerContent className="max-h-[85vh] flex flex-col bg-card border-border/50 [&>div.mx-auto]:mb-2">
          <DialogTitle className="sr-only">Trade Details</DialogTitle>
          <div className="flex flex-col overflow-hidden flex-1">
            <TradeDetailsContent trade={trade} onClose={onClose} />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 bg-card border-border/50 rounded-2xl max-h-[90vh] flex flex-col [&>button.absolute]:hidden" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Trade Details</DialogTitle>
        <TradeDetailsContent trade={trade} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

export default TradeDetailsDialog;