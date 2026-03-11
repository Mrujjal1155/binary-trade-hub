import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, Plus, Wallet, Loader2, Clock, History, ChevronDown, ShoppingCart, DollarSign, Star, CheckCircle2, Trophy } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading, Trade, getTradeCountdownMs, formatTradeCountdown } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';
import TradeDetailsDialog from './TradeDetailsDialog';
import MarketSelector from './MarketSelector';
import TimeTimerSelector from './TimeTimerSelector';
import CurrencyIcon from '@/components/CurrencyIcon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Open trade row with live countdown
const OpenTradeRow: React.FC<{ trade: Trade; onClick: () => void }> = ({ trade, onClick }) => {
  const [countdownMs, setCountdownMs] = useState(() => getTradeCountdownMs(trade));

  useEffect(() => {
    if (trade.status !== 'open') return;
    const interval = setInterval(() => {
      setCountdownMs(getTradeCountdownMs(trade));
    }, 100);
    return () => clearInterval(interval);
  }, [trade.created_at, trade.expiry_time, trade.status]);

  const totalMs = trade.expiry_time * 1000;
  const progress = totalMs > 0 ? Math.max(0, Math.min(100, ((totalMs - countdownMs) / totalMs) * 100)) : 100;
  const isExpiring = countdownMs < 5000 && countdownMs > 0;

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-muted/20 transition-all duration-150 group"
    >
      <div className="flex items-center gap-2">
        <div className={`w-0.5 h-8 rounded-full ${
          trade.status === 'open' ? 'bg-primary animate-pulse' :
          trade.status === 'won' ? 'bg-emerald-400' : 
          trade.status === 'refund' ? 'bg-amber-400' : 'bg-red-400'
        }`} />
        <div className="text-left">
          <p className="text-[10px] font-semibold text-foreground leading-tight group-hover:text-primary transition-colors">{trade.market_symbol}</p>
          <p className="text-[9px] text-muted-foreground/50 font-mono">
            {trade.direction === 'call' ? '↑' : '↓'} ${trade.amount}
          </p>
        </div>
      </div>
      <div className="text-right">
        {trade.status === 'open' ? (
          <div className="flex flex-col items-end gap-0.5">
            <span className={`text-[10px] font-bold font-mono tabular-nums ${isExpiring ? 'text-destructive animate-pulse' : 'text-primary'}`}>
              {formatTradeCountdown(countdownMs)}
            </span>
            <div className="w-12 h-1 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  isExpiring ? 'bg-destructive' : progress > 60 ? 'bg-warning' : 'bg-primary'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <span className={`text-[10px] font-bold font-mono ${
            trade.status === 'won' ? 'text-emerald-400' :
            trade.status === 'refund' ? 'text-amber-400' : 'text-red-400'
          }`}>
            {trade.status === 'won' ? `+$${(trade.profit || 0).toFixed(2)}` :
             trade.status === 'refund' ? '$0' : `-$${trade.amount.toFixed(0)}`}
          </span>
        )}
      </div>
    </button>
  );
};

const DesktopTradingPanel: React.FC = () => {
  const { selectedMarket, setSelectedMarket, markets, isDemo, expiryOptions, selectedExpiry, setSelectedExpiry, placeTrade, getOpenTrades, getClosedTrades } = useTrading();
  const { wallet } = useAuth();
  const { currentLevel } = useCurrentAccountLevel();
  const navigate = useNavigate();
  const { playTradeOpenSound } = useTradeSounds();
  const [amount, setAmount] = useState('1');
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);
  const [tradeNotification, setTradeNotification] = useState<{
    direction: 'call' | 'put';
    amount: number;
    symbol: string;
    expiry: string;
  } | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [marketSelectorOpen, setMarketSelectorOpen] = useState(false);
  const [tradesTab, setTradesTab] = useState<'active' | 'closed'>('active');

  // Favorites
  const FAVORITES_KEY = 'market_favorites';
  const [favIds, setFavIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]'); } catch { return []; }
  });
  // Re-sync when market selector closes
  useEffect(() => {
    if (!marketSelectorOpen) {
      try { setFavIds(JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]')); } catch {}
    }
  }, [marketSelectorOpen]);
  const favoriteMarkets = useMemo(() => {
    return markets.filter(m => favIds.includes(m.id) && m.is_active);
  }, [markets, favIds]);

  // Auto-dismiss trade notification
  useEffect(() => {
    if (tradeNotification) {
      const timer = setTimeout(() => setTradeNotification(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [tradeNotification]);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const baseProfitPercentage = selectedMarket?.profit_percentage || 87;
  const bonusPercentage = (!isDemo && currentLevel?.bonus_percentage) ? currentLevel.bonus_percentage : 0;
  const profitPercentage = baseProfitPercentage + bonusPercentage;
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
  const displayTrades = tradesTab === 'active' ? openTrades : closedTrades.slice(0, 15);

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
    
    // Show inline notification instead of sonner toast
    setTradeNotification({
      direction,
      amount: tradeAmount,
      symbol: selectedMarket?.symbol || 'Asset',
      expiry: selectedExpiry.label,
    });

    try {
      await placeTrade(tradeAmount, direction);
    } catch (error: any) {
      toast.error(error.message || 'Failed to place trade');
    } finally {
      setIsPlacingTrade(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-card/60 backdrop-blur-2xl border-l border-border/10">
      {/* Asset Selector Header */}
      <div className="px-3 py-2.5 border-b border-border/10">
        <DropdownMenu open={marketSelectorOpen} onOpenChange={setMarketSelectorOpen}>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center justify-between py-1.5 px-2 rounded-xl hover:bg-muted/20 transition-all duration-200">
              <div className="flex items-center gap-2">
                {selectedMarket && (
                  <>
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-bold ${
                      selectedMarket.type === 'crypto' ? 'bg-amber-500/15 text-amber-400' : 
                      selectedMarket.type === 'otc' ? 'bg-violet-500/15 text-violet-400' : 'bg-primary/15 text-primary'
                    }`}>
                      {selectedMarket.symbol.replace('OTC-', '').split('/')[0].slice(0, 2)}
                    </div>
                    <span className="font-bold text-sm text-foreground">{selectedMarket.symbol}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {bonusPercentage > 0 ? (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                    {baseProfitPercentage}+{bonusPercentage}%
                  </span>
                ) : (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">{profitPercentage}%</span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 p-3 bg-popover/95 backdrop-blur-xl border-border/15 max-h-[70vh] overflow-y-auto">
            <MarketSelector onSelect={() => setMarketSelectorOpen(false)} />
          </DropdownMenuContent>
        </DropdownMenu>

        {openTrades.length > 0 && (
          <div className="flex items-center gap-1.5 mt-1.5 px-2">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] text-primary font-medium">PENDING TRADE</span>
            <span className="ml-auto text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-md">{openTrades.length}</span>
          </div>
        )}
      </div>

      {/* Favorite Assets Quick Access */}
      {favoriteMarkets.length > 0 && (
        <div className="px-3 py-2 border-b border-border/10">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-medium">Favorites</span>
          </div>
          <div className="flex flex-col gap-1 max-h-[120px] overflow-y-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
            {favoriteMarkets.map((market) => (
              <button
                key={market.id}
                onClick={() => setSelectedMarket(market)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all ${
                  selectedMarket?.id === market.id
                    ? 'bg-primary/15 border border-primary/30'
                    : 'hover:bg-muted/20 border border-transparent'
                }`}
              >
                <CurrencyIcon symbol={market.symbol} size="xs" />
                <span className="text-xs font-semibold text-foreground flex-1 text-left">{market.symbol}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
                </span>
                <span className={`text-[10px] font-bold ${market.change_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {market.change_24h >= 0 ? '+' : ''}{market.change_24h.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TIME Section - Popup style like mobile */}
      <div className="px-3 py-3 border-b border-border/10">
        <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-medium">Time</span>
        <div className="mt-2">
          <TimeTimerSelector className="w-full justify-center py-2.5 rounded-xl bg-muted/15 border border-border/10" />
        </div>
      </div>

      {/* INVESTMENT Section */}
      <div className="px-3 py-2.5 border-b border-border/10">
        <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-medium">Investment</span>
        <div className="flex items-center gap-1.5 mt-1.5">
          <button
            onClick={() => adjustAmount(-1)}
            disabled={!canTrade}
            className="w-7 h-7 rounded-lg bg-muted/20 border border-border/10 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-all disabled:opacity-30"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="relative flex-1">
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-center text-base font-mono font-bold bg-muted/15 border-border/10 h-7 rounded-lg [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              min="1"
              step="1"
              disabled={!canTrade}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
          </div>
          <button
            onClick={() => adjustAmount(1)}
            disabled={!canTrade}
            className="w-7 h-7 rounded-lg bg-muted/20 border border-border/10 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-all disabled:opacity-30"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex gap-1 mt-1.5">
          {[1, 5, 10, 25, 50, 100].map((a) => (
            <button
              key={a}
              onClick={() => setAmount(a.toString())}
              disabled={!canTrade}
              className={`flex-1 py-0.5 rounded-md text-[9px] font-medium transition-all disabled:opacity-30 ${
                amount === a.toString()
                  ? 'text-primary font-bold bg-primary/10'
                  : 'text-muted-foreground/50 hover:text-muted-foreground hover:bg-muted/15'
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
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-bold hover:bg-amber-500/15 transition-all"
          >
            <Wallet className="w-3 h-3" />
            Deposit to Start Trading
          </button>
        </div>
      )}

      {/* Inline Trade Notification */}
      {tradeNotification && (
        <div className={`mx-3 mt-2 flex items-center gap-2 px-3 py-2 rounded-lg border animate-fade-in ${
          tradeNotification.direction === 'call'
            ? 'bg-success/10 border-success/20'
            : 'bg-destructive/10 border-destructive/20'
        }`}>
          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
            tradeNotification.direction === 'call' ? 'text-success' : 'text-destructive'
          }`} />
          <div className="flex-1 min-w-0">
            <p className={`text-[11px] font-semibold ${
              tradeNotification.direction === 'call' ? 'text-success' : 'text-destructive'
            }`}>
              {tradeNotification.direction === 'call' ? <><TrendingUp className="w-3.5 h-3.5 inline mr-0.5" /> UP</> : <><TrendingDown className="w-3.5 h-3.5 inline mr-0.5" /> DOWN</>} Trade Opening...
            </p>
            <p className="text-[10px] text-muted-foreground">
              ${tradeNotification.amount} • {tradeNotification.symbol} • {tradeNotification.expiry}
            </p>
          </div>
        </div>
      )}

      {/* UP Button */}
      <div className="px-3 pt-2.5">
        <button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
          className="group relative w-full overflow-hidden rounded-xl py-3 flex items-center justify-between px-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(145 70% 42%) 0%, hsl(145 70% 36%) 100%)',
            boxShadow: '0 4px 15px rgba(34, 197, 94, 0.25)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-white/0 to-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className="relative text-base font-black text-white tracking-tight">Up</span>
          {isPlacingTrade === 'call' ? (
            <Loader2 className="relative w-5 h-5 text-white animate-spin" />
          ) : (
            <TrendingUp className="relative w-5 h-5 text-white/80" />
          )}
        </button>
      </div>

      {/* Payout */}
      <div className="px-3 py-1.5 text-center">
        <span className="text-[11px] text-muted-foreground">Payout: </span>
        <span className="text-[11px] font-bold font-mono text-foreground">${totalPayout.toFixed(2)}</span>
      </div>

      {/* DOWN Button */}
      <div className="px-3 pb-2.5">
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
          className="group relative w-full overflow-hidden rounded-xl py-3 flex items-center justify-between px-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(0 70% 48%) 0%, hsl(0 70% 40%) 100%)',
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.25)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-white/0 to-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className="relative text-base font-black text-white tracking-tight">Down</span>
          {isPlacingTrade === 'put' ? (
            <Loader2 className="relative w-5 h-5 text-white animate-spin" />
          ) : (
            <TrendingDown className="relative w-5 h-5 text-white/80" />
          )}
        </button>
      </div>

      {/* ==================== TRADES SECTION ==================== */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-0 border-t border-border/10">
        {/* Trades Header with Tabs */}
        <div className="px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-foreground">Trades</span>
            <span className="px-1.5 py-0.5 rounded-md bg-muted/40 text-[9px] font-bold text-muted-foreground">
              {openTrades.length}
            </span>
          </div>
          <div className="flex items-center gap-0.5 bg-muted/15 rounded-lg p-0.5">
            <button
              onClick={() => setTradesTab('active')}
              className={`p-1 rounded-md transition-all ${
                tradesTab === 'active'
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted-foreground/40 hover:text-muted-foreground'
              }`}
              title="Active trades"
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTradesTab('closed')}
              className={`p-1 rounded-md transition-all ${
                tradesTab === 'closed'
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted-foreground/40 hover:text-muted-foreground'
              }`}
              title="Trade history"
            >
              <History className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('/top')}
              className="p-1 rounded-md transition-all text-amber-400/60 hover:text-amber-400 hover:bg-amber-400/10"
              title="Leaderboard"
            >
              <Trophy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Trade List */}
        <div className="flex-1 overflow-y-auto px-3 pb-2 scrollbar-thin">
          {displayTrades.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="w-10 h-10 rounded-2xl bg-muted/20 flex items-center justify-center mb-2">
                <ShoppingCart className="w-5 h-5 text-muted-foreground/20" />
              </div>
              <p className="text-[10px] text-muted-foreground/40 leading-relaxed max-w-[160px]">
                {tradesTab === 'active' ? 'No active trades' : 'No trade history yet'}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {displayTrades.map((trade) => (
                <OpenTradeRow
                  key={trade.id}
                  trade={trade}
                  onClick={() => { setSelectedTrade(trade); setDialogOpen(true); }}
                />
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
