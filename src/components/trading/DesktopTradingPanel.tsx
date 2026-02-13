import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, Plus, Wallet, Loader2, Clock, History, ChevronDown, ShoppingCart, Timer, DollarSign, RefreshCw, Star, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading, Trade } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import TradeDetailsDialog from './TradeDetailsDialog';
import MarketSelector from './MarketSelector';
import CurrencyIcon from '@/components/CurrencyIcon';
import TimeTimerSelector from './TimeTimerSelector';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const DesktopTradingPanel: React.FC = () => {
  const { selectedMarket, setSelectedMarket, markets, isDemo, expiryOptions, selectedExpiry, setSelectedExpiry, placeTrade, getOpenTrades, getClosedTrades } = useTrading();
  const { wallet } = useAuth();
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
  const [timeMode, setTimeMode] = useState<'timer' | 'time'>(() => {
    return (localStorage.getItem('desktopTimeMode') as 'timer' | 'time') || 'timer';
  });
  const [inlineTimePresets, setInlineTimePresets] = useState<{ label: string; seconds: number }[]>([]);
  const presetsScrollRef = useRef<HTMLDivElement>(null);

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

  // Auto-scroll to selected preset
  useEffect(() => {
    const container = presetsScrollRef.current;
    if (!container) return;
    const selected = container.querySelector('[data-preset-selected="true"]') as HTMLElement;
    if (selected) {
      selected.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedExpiry, timeMode]);

  // Generate time presets for TIME mode
  const generateTimePresets = useCallback(() => {
    const now = new Date();
    const intervals = [1, 2, 3, 4, 5, 10, 15, 30, 45, 60, 120, 180, 240];
    const presets = intervals.map(minutes => {
      const time = new Date(now.getTime() + minutes * 60000);
      const hours = time.getHours().toString().padStart(2, '0');
      const mins = time.getMinutes().toString().padStart(2, '0');
      return { label: `${hours}:${mins}`, seconds: Math.floor((time.getTime() - now.getTime()) / 1000) };
    });
    setInlineTimePresets(presets);
  }, []);

  useEffect(() => {
    generateTimePresets();
    const interval = setInterval(generateTimePresets, 60000);
    return () => clearInterval(interval);
  }, [generateTimePresets]);

  // Auto-dismiss trade notification
  useEffect(() => {
    if (tradeNotification) {
      const timer = setTimeout(() => setTradeNotification(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [tradeNotification]);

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
    <div className="flex flex-col h-full bg-card/80 backdrop-blur-xl border-l border-border/30">
      {/* Asset Selector Header */}
      <div className="px-3 py-2.5 border-b border-border/20">
        <DropdownMenu open={marketSelectorOpen} onOpenChange={setMarketSelectorOpen}>
          <DropdownMenuTrigger asChild>
            <button className="w-full flex items-center justify-between py-1.5 px-2 rounded-xl hover:bg-muted/40 transition-all duration-200">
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
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">{profitPercentage}%</span>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 p-3 bg-popover/95 backdrop-blur-xl border-border/30 max-h-[70vh] overflow-y-auto">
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
        <div className="px-3 py-2 border-b border-border/20">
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
                    : 'hover:bg-muted/40 border border-transparent'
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

      {/* TIME Section - Mobile-matching style */}
      <div className="px-3 py-3 border-b border-border/20">
        <span className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-medium">Time</span>
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={() => {
              if (timeMode === 'time') {
                const idx = inlineTimePresets.findIndex(p => p.label === selectedExpiry.label);
                if (idx > 0) {
                  const prev = inlineTimePresets[idx - 1];
                  setSelectedExpiry({ label: prev.label, value: prev.seconds });
                }
              } else {
                const idx = expiryOptions.findIndex(o => o.value === selectedExpiry.value);
                if (idx > 0) setSelectedExpiry(expiryOptions[idx - 1]);
              }
            }}
            className="w-8 h-8 rounded-full bg-muted/30 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <div className="w-full flex items-center justify-center gap-2 h-9 rounded-xl bg-muted/20 border border-border/30">
              {timeMode === 'time' ? (
                <Clock className="w-4 h-4 text-primary" />
              ) : (
                <Timer className="w-4 h-4 text-primary" />
              )}
              <span className="font-mono font-bold text-base text-foreground">{selectedExpiry.label}</span>
            </div>
          </div>
          <button
            onClick={() => {
              if (timeMode === 'time') {
                const idx = inlineTimePresets.findIndex(p => p.label === selectedExpiry.label);
                if (idx < inlineTimePresets.length - 1) {
                  const next = inlineTimePresets[idx + 1];
                  setSelectedExpiry({ label: next.label, value: next.seconds });
                }
              } else {
                const idx = expiryOptions.findIndex(o => o.value === selectedExpiry.value);
                if (idx < expiryOptions.length - 1) setSelectedExpiry(expiryOptions[idx + 1]);
              }
            }}
            className="w-8 h-8 rounded-full bg-muted/30 border border-border/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* SWITCH TIME button */}
        <button
          onClick={() => {
            setTimeMode(prev => {
              const next = prev === 'timer' ? 'time' : 'timer';
              localStorage.setItem('desktopTimeMode', next);
              return next;
            });
          }}
          className="w-full flex items-center justify-center gap-1.5 mt-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-primary hover:text-primary/80 transition-all"
        >
          <RefreshCw className="w-3 h-3" />
          Switch {timeMode === 'timer' ? 'Time' : 'Timer'}
        </button>

        {/* Presets grid */}
        <div className="max-h-[160px] overflow-y-auto mt-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent" ref={presetsScrollRef}>
          <div className="grid grid-cols-3 gap-1.5">
            {timeMode === 'timer' ? (
              <>
                {[
                  { label: '00:05', value: 5 },
                  { label: '00:10', value: 10 },
                  { label: '00:15', value: 15 },
                  { label: '00:30', value: 30 },
                  { label: '01:00', value: 60 },
                  { label: '02:00', value: 120 },
                  { label: '05:00', value: 300 },
                  { label: '10:00', value: 600 },
                  { label: '15:00', value: 900 },
                  { label: '30:00', value: 1800 },
                  { label: '01:00:00', value: 3600 },
                  { label: '02:00:00', value: 7200 },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    data-preset-selected={selectedExpiry.value === preset.value ? 'true' : undefined}
                    onClick={() => {
                      const opt = expiryOptions.find(o => o.value === preset.value);
                      if (opt) setSelectedExpiry(opt);
                      else setSelectedExpiry({ label: preset.label, value: preset.value });
                    }}
                    className={`py-2 rounded-lg text-[11px] font-mono font-medium transition-all duration-200 ${
                      selectedExpiry.value === preset.value
                        ? 'text-primary-foreground font-bold bg-primary shadow-sm border border-primary'
                        : 'text-muted-foreground bg-muted/20 border border-border/20 hover:bg-muted/40 hover:text-foreground'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </>
            ) : (
              <>
                {inlineTimePresets.map((preset, idx) => (
                  <button
                    key={idx}
                    data-preset-selected={selectedExpiry.label === preset.label ? 'true' : undefined}
                    onClick={() => {
                      setSelectedExpiry({ label: preset.label, value: preset.seconds });
                    }}
                    className={`py-2 rounded-lg text-[11px] font-mono font-medium transition-all duration-200 ${
                      selectedExpiry.label === preset.label
                        ? 'text-primary-foreground font-bold bg-primary shadow-sm border border-primary'
                        : 'text-muted-foreground bg-muted/20 border border-border/20 hover:bg-muted/40 hover:text-foreground'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* INVESTMENT Section */}
      <div className="px-3 py-2.5 border-b border-border/20">
        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-medium">Investment</span>
        <div className="flex items-center gap-1.5 mt-1.5">
          <button
            onClick={() => adjustAmount(-1)}
            disabled={!canTrade}
            className="w-7 h-7 rounded-lg bg-muted/40 border border-border/20 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all disabled:opacity-30"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="relative flex-1">
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="text-center text-base font-mono font-bold bg-muted/20 border-border/20 h-7 rounded-lg [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              min="1"
              step="1"
              disabled={!canTrade}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
          </div>
          <button
            onClick={() => adjustAmount(1)}
            disabled={!canTrade}
            className="w-7 h-7 rounded-lg bg-muted/40 border border-border/20 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all disabled:opacity-30"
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
                  : 'text-muted-foreground/60 hover:text-muted-foreground hover:bg-muted/30'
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
              {tradeNotification.direction === 'call' ? '📈 UP' : '📉 DOWN'} Trade Opening...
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
      <div className="flex-1 overflow-hidden flex flex-col min-h-0 border-t border-border/20">
        {/* Trades Header with Tabs */}
        <div className="px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-foreground">Trades</span>
            <span className="px-1.5 py-0.5 rounded-md bg-muted/40 text-[9px] font-bold text-muted-foreground">
              {openTrades.length}
            </span>
          </div>
          <div className="flex items-center gap-0.5 bg-muted/30 rounded-lg p-0.5">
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
                <button
                  key={trade.id}
                  onClick={() => { setSelectedTrade(trade); setDialogOpen(true); }}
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
                      <span className="text-[9px] font-medium text-primary bg-primary/10 px-1.5 py-0.5 rounded-md">ACTIVE</span>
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
