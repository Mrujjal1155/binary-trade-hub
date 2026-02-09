import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Plus, AlertTriangle, Wallet, Zap, Loader2, Clock, History, ChevronDown, ShoppingCart } from 'lucide-react';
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
    <div className="flex flex-col h-full bg-card border-l border-border/50">
      {/* Asset Selector Header */}
      <div className="p-3 border-b border-border/30">
        <DropdownMenu open={marketSelectorOpen} onOpenChange={setMarketSelectorOpen}>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 transition-colors">
              <div className="flex items-center gap-2">
                {selectedMarket && (
                  <>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      selectedMarket.type === 'crypto' ? 'bg-warning/15 text-warning' : 
                      selectedMarket.type === 'otc' ? 'bg-purple-500/15 text-purple-400' : 'bg-primary/15 text-primary'
                    }`}>
                      {selectedMarket.symbol.replace('OTC-', '').split('/')[0].slice(0, 2)}
                    </div>
                    <span className="font-bold text-sm text-foreground">{selectedMarket.symbol}</span>
                    <span className="text-xs font-bold text-success">{profitPercentage}%</span>
                  </>
                )}
              </div>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 p-3 bg-popover border-border max-h-[70vh] overflow-y-auto">
            <MarketSelector onSelect={() => setMarketSelectorOpen(false)} />
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Pending Trade indicator */}
        {openTrades.length > 0 && (
          <div className="flex items-center gap-2 mt-2 px-2">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-primary font-medium">PENDING TRADE</span>
            <div className="ml-auto w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-[10px] font-bold text-primary">{openTrades.length}</span>
            </div>
          </div>
        )}
      </div>

      {/* Time Selector */}
      <div className="px-3 py-3 border-b border-border/30">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wide">Time</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              const idx = expiryOptions.findIndex(o => o.value === selectedExpiry.value);
              if (idx > 0) setSelectedExpiry(expiryOptions[idx - 1]);
            }}
            className="w-8 h-8 rounded-lg bg-secondary/60 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="flex-1 text-center">
            <span className="text-lg font-mono font-bold text-foreground">{selectedExpiry.label}</span>
          </div>
          <button
            onClick={() => {
              const idx = expiryOptions.findIndex(o => o.value === selectedExpiry.value);
              if (idx < expiryOptions.length - 1) setSelectedExpiry(expiryOptions[idx + 1]);
            }}
            className="w-8 h-8 rounded-lg bg-secondary/60 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {/* Quick time presets */}
        <div className="flex gap-1 mt-2">
          {expiryOptions.slice(0, 5).map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedExpiry(option)}
              className={`flex-1 px-1 py-1 rounded text-[10px] font-medium transition-all ${
                selectedExpiry.value === option.value
                  ? 'bg-primary/20 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Investment Amount */}
      <div className="px-3 py-3 border-b border-border/30">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wide">Investment</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => adjustAmount(-1)}
            disabled={!canTrade}
            className="w-8 h-8 rounded-lg bg-secondary/60 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="relative flex-1">
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-center text-lg font-mono font-bold bg-secondary/40 border-border/40 h-8 rounded-lg"
              min="1"
              step="1"
              disabled={!canTrade}
            />
          </div>
          <button
            onClick={() => adjustAmount(1)}
            disabled={!canTrade}
            className="w-8 h-8 rounded-lg bg-secondary/60 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {/* Quick amounts row */}
        <div className="flex gap-1 mt-2">
          {[1, 5, 10, 25, 50, 100].map((a) => (
            <button
              key={a}
              onClick={() => setAmount(a.toString())}
              disabled={!canTrade}
              className={`flex-1 px-1 py-1 rounded text-[10px] font-medium transition-all disabled:opacity-40 ${
                amount === a.toString()
                  ? 'bg-primary/20 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              ${a}
            </button>
          ))}
        </div>
      </div>

      {/* Deposit Warning */}
      {insufficientRealBalance && (
        <div className="px-3 py-2">
          <button
            onClick={() => navigate('/wallet')}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-warning/15 border border-warning/30 text-warning text-xs font-bold hover:bg-warning/20 transition-all"
          >
            <Wallet className="w-3.5 h-3.5" />
            Deposit to Start Trading
          </button>
        </div>
      )}

      {/* UP Button */}
      <div className="px-3 pt-3">
        <button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
          className="group relative w-full overflow-hidden rounded-xl py-3 flex items-center justify-between px-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(145 75% 45%) 0%, hsl(145 75% 38%) 100%)',
            boxShadow: '0 4px 15px rgba(34, 197, 94, 0.35)',
          }}
        >
          <span className="text-lg font-black text-white tracking-tight">Up</span>
          {isPlacingTrade === 'call' ? (
            <Loader2 className="w-5 h-5 text-white animate-spin" />
          ) : (
            <TrendingUp className="w-5 h-5 text-white" />
          )}
        </button>
      </div>

      {/* Payout */}
      <div className="px-3 py-2 text-center">
        <span className="text-xs text-muted-foreground">Your payout: </span>
        <span className="text-sm font-bold font-mono text-foreground">{totalPayout.toFixed(2)} $</span>
      </div>

      {/* DOWN Button */}
      <div className="px-3 pb-3">
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
          className="group relative w-full overflow-hidden rounded-xl py-3 flex items-center justify-between px-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(0 75% 50%) 0%, hsl(0 75% 42%) 100%)',
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.35)',
          }}
        >
          <span className="text-lg font-black text-white tracking-tight">Down</span>
          {isPlacingTrade === 'put' ? (
            <Loader2 className="w-5 h-5 text-white animate-spin" />
          ) : (
            <TrendingDown className="w-5 h-5 text-white" />
          )}
        </button>
      </div>

      {/* Trade History Section - Compact */}
      <div className="flex-1 border-t border-border/30 overflow-hidden flex flex-col min-h-0">
        <div className="px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground">Trades</span>
            <span className="px-1.5 py-0.5 rounded bg-secondary text-[10px] font-bold text-muted-foreground">
              {openTrades.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-muted-foreground" />
            <History className="w-3 h-3 text-muted-foreground" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {openTrades.length === 0 && closedTrades.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <ShoppingCart className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                You don't have a trade history yet. You can open a trade using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {[...openTrades, ...closedTrades.slice(0, 5)].map((trade) => (
                <button
                  key={trade.id}
                  onClick={() => { setSelectedTrade(trade); setDialogOpen(true); }}
                  className="w-full flex items-center justify-between p-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-6 rounded-full ${
                      trade.status === 'open' ? 'bg-primary animate-pulse' :
                      trade.status === 'won' ? 'bg-success' : 
                      trade.status === 'refund' ? 'bg-warning' : 'bg-destructive'
                    }`} />
                    <div className="text-left">
                      <p className="text-xs font-medium text-foreground">{trade.market_symbol}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {trade.direction === 'call' ? '↑ UP' : '↓ DOWN'} • ${trade.amount}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {trade.status === 'open' ? (
                      <span className="text-[10px] font-medium text-primary">ACTIVE</span>
                    ) : (
                      <span className={`text-xs font-bold font-mono ${
                        trade.status === 'won' ? 'text-success' :
                        trade.status === 'refund' ? 'text-warning' : 'text-destructive'
                      }`}>
                        {trade.status === 'won' ? `+$${(trade.profit || 0).toFixed(2)}` :
                         trade.status === 'refund' ? '$0.00' : `-$${trade.amount.toFixed(2)}`}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Trade Details Dialog */}
      <TradeDetailsDialog
        trade={selectedTrade}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};

export default DesktopTradingPanel;
