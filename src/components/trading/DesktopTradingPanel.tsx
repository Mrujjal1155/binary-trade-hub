import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Plus, Wallet, Loader2, Clock, History, ChevronDown, ShoppingCart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading, Trade } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import TradeDetailsDialog from './TradeDetailsDialog';
import MarketSelector from './MarketSelector';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const DesktopTradingPanel: React.FC = () => {
  const { selectedMarket, isDemo, expiryOptions, selectedExpiry, setSelectedExpiry, placeTrade, getOpenTrades, getClosedTrades } = useTrading();
  const { wallet } = useAuth();
  const navigate = useNavigate();
  const { playTradeOpenSound } = useTradeSounds();
  const [amount, setAmount] = useState('1');
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [marketSelectorOpen, setMarketSelectorOpen] = useState(false);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const profitPercentage = selectedMarket?.profit_percentage || 87;
  const profitAmount = selectedMarket ? (parseFloat(amount) * profitPercentage / 100) : 0;
  const totalPayout = parseFloat(amount) + profitAmount;
  
  const canTrade = isDemo || balance > 0;
  const insufficientRealBalance = !isDemo && balance === 0;

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    setAmount(Math.max(1, current + delta).toString());
  };

  const openTrades = getOpenTrades();
  const closedTrades = getClosedTrades();

  const handleTrade = async (direction: 'call' | 'put') => {
    if (isPlacingTrade) return;
    
    if (insufficientRealBalance) {
      toast.error('Please deposit to start real trading');
      navigate('/wallet');
      return;
    }

    const tradeAmount = parseFloat(amount);
    if (isNaN(tradeAmount) || tradeAmount <= 0) { toast.error('Please enter a valid amount'); return; }
    if (tradeAmount > balance) { toast.error('Insufficient balance'); return; }
    if (tradeAmount < 1) { toast.error('Minimum trade amount is $1'); return; }

    setIsPlacingTrade(direction);
    playTradeOpenSound();
    
    const directionEmoji = direction === 'call' ? '📈' : '📉';
    const directionText = direction === 'call' ? 'UP' : 'DOWN';
    toast.success(`${directionEmoji} ${directionText} Trade Opening...`, {
      description: `$${tradeAmount} • ${selectedMarket?.symbol || 'Asset'} • ${selectedExpiry.label}`,
      duration: 2000,
    });

    try {
      placeTrade(tradeAmount, direction).catch((error: any) => {
        toast.error(error.message || 'Failed to place trade');
      });
      setTimeout(() => setIsPlacingTrade(null), 300);
    } catch (error: any) {
      setIsPlacingTrade(null);
      toast.error(error.message || 'Failed to place trade');
    }
  };

  return (
    <div className="flex flex-col h-full bg-card/95 border-l border-border/40">
      {/* Asset Selector Header - Compact */}
      <div className="px-3 py-2 border-b border-border/30">
        <DropdownMenu open={marketSelectorOpen} onOpenChange={setMarketSelectorOpen}>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center justify-between py-1 rounded hover:bg-secondary/30 transition-colors">
              <div className="flex items-center gap-2">
                {selectedMarket && (
                  <>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${
                      selectedMarket.type === 'crypto' ? 'bg-warning/15 text-warning' : 
                      selectedMarket.type === 'otc' ? 'bg-purple-500/15 text-purple-400' : 'bg-primary/15 text-primary'
                    }`}>
                      {selectedMarket.symbol.replace('OTC-', '').split('/')[0].slice(0, 2)}
                    </div>
                    <span className="font-bold text-sm text-foreground">{selectedMarket.symbol}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-success">{profitPercentage}%</span>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 p-3 bg-popover border-border max-h-[70vh] overflow-y-auto">
            <MarketSelector onSelect={() => setMarketSelectorOpen(false)} />
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Pending Trade indicator */}
        {openTrades.length > 0 && (
          <div className="flex items-center gap-1.5 mt-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] text-primary font-medium">PENDING TRADE</span>
            <span className="ml-auto text-[10px] font-bold text-primary bg-primary/10 px-1.5 rounded">{openTrades.length}</span>
          </div>
        )}
      </div>

      {/* Time Selector - Quotex style */}
      <div className="px-3 py-2 border-b border-border/30">
        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider">Time</span>
        <div className="flex items-center gap-1 mt-1">
          <button
            onClick={() => {
              const idx = expiryOptions.findIndex(o => o.value === selectedExpiry.value);
              if (idx > 0) setSelectedExpiry(expiryOptions[idx - 1]);
            }}
            className="w-7 h-7 rounded bg-secondary/50 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="flex-1 text-center">
            <span className="text-base font-mono font-bold text-foreground">{selectedExpiry.label}</span>
          </div>
          <button
            onClick={() => {
              const idx = expiryOptions.findIndex(o => o.value === selectedExpiry.value);
              if (idx < expiryOptions.length - 1) setSelectedExpiry(expiryOptions[idx + 1]);
            }}
            className="w-7 h-7 rounded bg-secondary/50 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        {/* Switch time link */}
        <div className="flex gap-1 mt-1">
          {expiryOptions.slice(0, 6).map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedExpiry(option)}
              className={`flex-1 py-0.5 rounded text-[9px] font-medium transition-all ${
                selectedExpiry.value === option.value
                  ? 'text-primary font-bold'
                  : 'text-muted-foreground/60 hover:text-muted-foreground'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Investment Amount - Quotex style */}
      <div className="px-3 py-2 border-b border-border/30">
        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider">Investment</span>
        <div className="flex items-center gap-1 mt-1">
          <button
            onClick={() => adjustAmount(-1)}
            disabled={!canTrade}
            className="w-7 h-7 rounded bg-secondary/50 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-30"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="relative flex-1">
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-center text-base font-mono font-bold bg-transparent border-border/30 h-7 rounded [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              min="1"
              step="1"
              disabled={!canTrade}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
          </div>
          <button
            onClick={() => adjustAmount(1)}
            disabled={!canTrade}
            className="w-7 h-7 rounded bg-secondary/50 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-30"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        {/* Quick switch amounts */}
        <div className="flex gap-1 mt-1">
          {[1, 5, 10, 25, 50, 100].map((a) => (
            <button
              key={a}
              onClick={() => setAmount(a.toString())}
              disabled={!canTrade}
              className={`flex-1 py-0.5 rounded text-[9px] font-medium transition-all disabled:opacity-30 ${
                amount === a.toString()
                  ? 'text-primary font-bold'
                  : 'text-muted-foreground/60 hover:text-muted-foreground'
              }`}
            >
              ${a}
            </button>
          ))}
        </div>
      </div>

      {/* Deposit Warning */}
      {insufficientRealBalance && (
        <div className="px-3 py-1.5">
          <button
            onClick={() => navigate('/wallet')}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-warning/10 border border-warning/20 text-warning text-[10px] font-bold hover:bg-warning/15 transition-all"
          >
            <Wallet className="w-3 h-3" />
            Deposit to Start Trading
          </button>
        </div>
      )}

      {/* UP Button - Quotex style */}
      <div className="px-3 pt-2">
        <button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
          className="group relative w-full overflow-hidden rounded-lg py-2.5 flex items-center justify-between px-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(145 70% 42%) 0%, hsl(145 70% 36%) 100%)',
            boxShadow: '0 3px 10px rgba(34, 197, 94, 0.3)',
          }}
        >
          <span className="text-base font-black text-white tracking-tight">Up</span>
          {isPlacingTrade === 'call' ? (
            <Loader2 className="w-4.5 h-4.5 text-white animate-spin" />
          ) : (
            <TrendingUp className="w-4.5 h-4.5 text-white/80" />
          )}
        </button>
      </div>

      {/* Payout - Minimal */}
      <div className="px-3 py-1.5 text-center">
        <span className="text-[11px] text-muted-foreground">Your payout: </span>
        <span className="text-[11px] font-bold font-mono text-foreground">{totalPayout.toFixed(2)} $</span>
      </div>

      {/* DOWN Button - Quotex style */}
      <div className="px-3 pb-2">
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
          className="group relative w-full overflow-hidden rounded-lg py-2.5 flex items-center justify-between px-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(0 70% 48%) 0%, hsl(0 70% 40%) 100%)',
            boxShadow: '0 3px 10px rgba(239, 68, 68, 0.3)',
          }}
        >
          <span className="text-base font-black text-white tracking-tight">Down</span>
          {isPlacingTrade === 'put' ? (
            <Loader2 className="w-4.5 h-4.5 text-white animate-spin" />
          ) : (
            <TrendingDown className="w-4.5 h-4.5 text-white/80" />
          )}
        </button>
      </div>

      {/* Thin separator */}
      <div className="mx-3 border-t border-border/20" />

      {/* Trade History Section - Ultra compact */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="px-3 py-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-foreground">Trades</span>
            <span className="px-1 py-0.5 rounded bg-secondary/50 text-[9px] font-bold text-muted-foreground">
              {openTrades.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-muted-foreground/50" />
            <History className="w-3 h-3 text-muted-foreground/50" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-2">
          {openTrades.length === 0 && closedTrades.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <ShoppingCart className="w-8 h-8 text-muted-foreground/20 mb-2" />
              <p className="text-[10px] text-muted-foreground/60 leading-relaxed max-w-[180px]">
                You don't have a trade history yet. You can open a trade using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {[...openTrades, ...closedTrades.slice(0, 8)].map((trade) => (
                <button
                  key={trade.id}
                  onClick={() => { setSelectedTrade(trade); setDialogOpen(true); }}
                  className="w-full flex items-center justify-between py-1.5 px-1.5 rounded hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-1.5">
                    <div className={`w-1 h-5 rounded-full ${
                      trade.status === 'open' ? 'bg-primary animate-pulse' :
                      trade.status === 'won' ? 'bg-success' : 
                      trade.status === 'refund' ? 'bg-warning' : 'bg-destructive'
                    }`} />
                    <div className="text-left">
                      <p className="text-[10px] font-medium text-foreground leading-tight">{trade.market_symbol}</p>
                      <p className="text-[9px] text-muted-foreground/60">
                        {trade.direction === 'call' ? '↑' : '↓'} ${trade.amount}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {trade.status === 'open' ? (
                      <span className="text-[9px] font-medium text-primary">ACTIVE</span>
                    ) : (
                      <span className={`text-[10px] font-bold font-mono ${
                        trade.status === 'won' ? 'text-success' :
                        trade.status === 'refund' ? 'text-warning' : 'text-destructive'
                      }`}>
                        {trade.status === 'won' ? `+$${(trade.profit || 0).toFixed(2)}` :
                         trade.status === 'refund' ? '$0' : `-$${trade.amount.toFixed(0)}`}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <TradeDetailsDialog
        trade={selectedTrade}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};

export default DesktopTradingPanel;
