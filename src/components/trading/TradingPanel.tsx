import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, TrendingDown, Clock, Percent, DollarSign, Minus, Plus, AlertTriangle, Wallet, Sparkles, CircleDollarSign, Timer, Zap, Loader2 } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useTradeSounds } from '@/hooks/useTradeSounds';

interface TradingPanelProps {
  onAmountChange?: (amount: string) => void;
}

const TradingPanel: React.FC<TradingPanelProps> = ({ onAmountChange }) => {
  const { selectedMarket, isDemo, setIsDemo, expiryOptions, selectedExpiry, setSelectedExpiry, placeTrade } = useTrading();
  const { wallet } = useAuth();
  const navigate = useNavigate();
  const { playTradeOpenSound } = useTradeSounds();
  const [amount, setAmount] = useState('100');
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const profitPercentage = selectedMarket?.profit_percentage || 85;
  const profitAmount = selectedMarket ? (parseFloat(amount) * profitPercentage / 100) : 0;
  const totalPayout = parseFloat(amount) + profitAmount;
  
  const canTrade = isDemo || balance > 0;
  const insufficientRealBalance = !isDemo && balance === 0;

  const handleAmountChange = (value: string) => {
    setAmount(value);
    onAmountChange?.(value);
  };

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const newAmount = Math.max(1, current + delta);
    handleAmountChange(newAmount.toString());
  };

  const handleTrade = async (direction: 'call' | 'put') => {
    // Prevent double-clicks
    if (isPlacingTrade) return;
    
    if (insufficientRealBalance) {
      toast.error('Please deposit to start real trading');
      navigate('/wallet');
      return;
    }

    const tradeAmount = parseFloat(amount);
    
    if (isNaN(tradeAmount) || tradeAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (tradeAmount > balance) {
      toast.error('Insufficient balance');
      return;
    }

    if (tradeAmount < 1) {
      toast.error('Minimum trade amount is $1');
      return;
    }

    // INSTANT feedback
    setIsPlacingTrade(direction);
    playTradeOpenSound();
    
    const directionIcon = direction === 'call' ? '▲' : '▼';
    const directionText = direction === 'call' ? 'UP' : 'DOWN';
    const expiryText = selectedExpiry.label;
    toast.success(
      `${directionIcon} ${directionText} Trade Opening...`,
      {
        description: `$${tradeAmount} • ${selectedMarket?.symbol || 'Asset'} • ${expiryText}`,
        duration: 2000,
      }
    );

    try {
      // Execute in background
      placeTrade(tradeAmount, direction).catch((error: any) => {
        toast.error(error.message || 'Failed to place trade');
      });
      
      setTimeout(() => {
        setIsPlacingTrade(null);
      }, 300);
    } catch (error: any) {
      setIsPlacingTrade(null);
      toast.error(error.message || 'Failed to place trade');
    }
  };

  const quickAmounts = [10, 25, 50, 100, 250, 500];

  return (
    <div className="glass-card overflow-hidden h-full">
      {/* Header with Mode Toggle */}
      <div className="p-4 border-b border-border/30 bg-gradient-to-r from-card to-card/80">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Trade</h3>
          
          {/* Demo/Real Toggle - Binolla Style */}
          <div className="flex items-center gap-0.5 p-1 rounded-xl bg-secondary/60 border border-border/50">
            <button
              onClick={() => setIsDemo(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
                isDemo 
                  ? 'bg-primary text-primary-foreground shadow-md' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Demo
            </button>
            <button
              onClick={() => setIsDemo(false)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${
                !isDemo 
                  ? 'bg-success text-white shadow-md' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CircleDollarSign className="w-3.5 h-3.5" />
              Live
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-5 space-y-4">
        {/* Balance Card - Enhanced Gradient */}
        <div className={`p-4 rounded-2xl transition-all duration-300 ${
          isDemo 
            ? 'bg-gradient-to-br from-primary/15 via-primary/10 to-primary/5 border border-primary/25' 
            : 'bg-gradient-to-br from-success/15 via-success/10 to-success/5 border border-success/25'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide">Balance</p>
              <p className={`text-2xl font-black font-mono tracking-tight ${isDemo ? 'text-primary' : 'text-success'}`}>
                ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
              isDemo 
                ? 'bg-primary/25 text-primary' 
                : 'bg-success/25 text-success'
            }`}>
              {isDemo ? <Sparkles className="w-3.5 h-3.5" /> : <CircleDollarSign className="w-3.5 h-3.5" />}
              {isDemo ? 'DEMO' : 'LIVE'}
            </div>
          </div>
        </div>

        {/* Deposit Warning */}
        {insufficientRealBalance && (
          <button
            onClick={() => navigate('/wallet')}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-warning/20 to-warning/10 border border-warning/30 text-warning text-sm font-bold hover:from-warning/25 hover:to-warning/15 transition-all"
          >
            <Wallet className="w-4 h-4" />
            Deposit to Start Trading
          </button>
        )}

        {/* Real Money Warning */}
        {!isDemo && balance > 0 && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20">
            <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
            <p className="text-xs text-destructive/90 font-medium">Real money trading. Trade responsibly.</p>
          </div>
        )}

        {/* Asset Info Card */}
        {selectedMarket && (
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm ${
                  selectedMarket.type === 'crypto' ? 'bg-warning/15 text-warning' : 'bg-primary/15 text-primary'
                }`}>
                  {selectedMarket.symbol.split('/')[0].slice(0, 3)}
                </div>
                <div>
                  <p className="font-bold text-foreground">{selectedMarket.symbol}</p>
                  <p className="text-xs text-muted-foreground">{selectedMarket.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-lg text-foreground">
                  {selectedMarket.current_price < 1 
                    ? selectedMarket.current_price.toFixed(5) 
                    : selectedMarket.current_price >= 1000 
                      ? `$${selectedMarket.current_price.toFixed(2)}`
                      : selectedMarket.current_price.toFixed(4)}
                </p>
                <div className="flex items-center justify-end gap-1 text-success">
                  <Zap className="w-3 h-3" />
                  <span className="text-xs font-bold">{profitPercentage}% profit</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Amount Input Section */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-primary" />
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Investment</label>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => adjustAmount(-10)}
              disabled={!canTrade}
              className="w-12 h-12 rounded-xl bg-secondary/60 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-border transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Minus className="w-5 h-5" />
            </button>
            <div className="relative flex-1">
              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="number"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="pl-10 text-center text-xl font-mono font-bold bg-secondary/60 border-border/40 h-12 rounded-xl"
                min="1"
                step="1"
                disabled={!canTrade}
              />
            </div>
            <button
              onClick={() => adjustAmount(10)}
              disabled={!canTrade}
              className="w-12 h-12 rounded-xl bg-secondary/60 border border-border/40 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-border transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          
          {/* Quick Amounts */}
          <div className="flex flex-wrap gap-2 mt-3">
            {quickAmounts.map((a) => (
              <button
                key={a}
                onClick={() => handleAmountChange(a.toString())}
                disabled={!canTrade}
                className={`flex-1 min-w-[55px] px-2 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                  amount === a.toString() 
                    ? 'bg-primary/20 text-primary border-2 border-primary/40' 
                    : 'bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
                }`}
              >
                ${a}
              </button>
            ))}
          </div>
        </div>

        {/* Expiry Selection */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Timer className="w-4 h-4 text-primary" />
            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Expiry Time</label>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {expiryOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setSelectedExpiry(option)}
                disabled={!canTrade}
                className={`p-3 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                  selectedExpiry.value === option.value
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
                    : 'bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Payout Preview - Binolla Style */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-success/15 via-success/10 to-success/5 border border-success/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-success" />
              <span className="text-sm font-medium text-muted-foreground">Total Payout</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black font-mono text-success">
                ${totalPayout.toFixed(2)}
              </span>
              <p className="text-xs text-success/70">+${profitAmount.toFixed(2)} profit</p>
            </div>
          </div>
        </div>

        {/* Trading Buttons - Binolla/IQ Option Style */}
        <div className="hidden lg:grid grid-cols-2 gap-4 pt-2">
          <button
            onClick={() => handleTrade('put')}
            disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-2xl py-5 flex flex-col items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(180deg, hsl(0 75% 55%) 0%, hsl(0 75% 45%) 100%)',
              boxShadow: '0 8px 25px rgba(239, 68, 68, 0.4), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            {isPlacingTrade === 'put' ? (
              <Loader2 className="w-7 h-7 text-white animate-spin" />
            ) : (
              <TrendingDown className="w-7 h-7 text-white drop-shadow-sm" />
            )}
            <span className="text-xl font-black text-white tracking-tight drop-shadow-sm">DOWN</span>
            <span className="text-[10px] font-medium text-white/70 uppercase tracking-wider">Sell / Put</span>
          </button>

          <button
            onClick={() => handleTrade('call')}
            disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-2xl py-5 flex flex-col items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 hover:scale-[1.02] active:scale-[0.98]"
            style={{
              background: 'linear-gradient(180deg, hsl(145 75% 50%) 0%, hsl(145 75% 40%) 100%)',
              boxShadow: '0 8px 25px rgba(34, 197, 94, 0.4), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            {isPlacingTrade === 'call' ? (
              <Loader2 className="w-7 h-7 text-white animate-spin" />
            ) : (
              <TrendingUp className="w-7 h-7 text-white drop-shadow-sm" />
            )}
            <span className="text-xl font-black text-white tracking-tight drop-shadow-sm">UP</span>
            <span className="text-[10px] font-medium text-white/70 uppercase tracking-wider">Buy / Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default TradingPanel;
