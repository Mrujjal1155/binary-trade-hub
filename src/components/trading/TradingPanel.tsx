import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, TrendingDown, Clock, Percent, DollarSign, Minus, Plus, AlertTriangle, Wallet, Sparkles, CircleDollarSign } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface TradingPanelProps {
  onAmountChange?: (amount: string) => void;
}

const TradingPanel: React.FC<TradingPanelProps> = ({ onAmountChange }) => {
  const { selectedMarket, isDemo, setIsDemo, expiryOptions, selectedExpiry, setSelectedExpiry, placeTrade } = useTrading();
  const { wallet } = useAuth();
  const navigate = useNavigate();
  const [amount, setAmount] = useState('100');

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const profitAmount = selectedMarket ? (parseFloat(amount) * selectedMarket.profit_percentage / 100) : 0;
  
  // Check if trading is allowed (Real account needs balance > 0)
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

    try {
      await placeTrade(tradeAmount, direction);
      const directionEmoji = direction === 'call' ? '📈' : '📉';
      const directionText = direction === 'call' ? 'UP' : 'DOWN';
      const expiryText = selectedExpiry.label;
      toast.success(
        `${directionEmoji} ${directionText} Trade Opened!`,
        {
          description: `$${tradeAmount} • ${selectedMarket?.symbol || 'Asset'} • ${expiryText}`,
          duration: 3000,
        }
      );
    } catch (error: any) {
      toast.error(error.message || 'Failed to place trade');
    }
  };

  const quickAmounts = [10, 25, 50, 100, 250, 500];

  return (
    <div className="glass-card p-4 lg:p-6 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 lg:mb-6">
        <h3 className="text-base lg:text-lg font-semibold text-foreground">Place Trade</h3>
        
        {/* Demo/Real Toggle - Enhanced */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary/50 border border-border/50">
          <button
            onClick={() => setIsDemo(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs lg:text-sm font-semibold transition-all touch-target ${
              isDemo 
                ? 'bg-primary text-primary-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo
          </button>
          <button
            onClick={() => setIsDemo(false)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs lg:text-sm font-semibold transition-all touch-target ${
              !isDemo 
                ? 'bg-success text-success-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <CircleDollarSign className="w-3.5 h-3.5" />
            Live
          </button>
        </div>
      </div>

      {/* Insufficient Balance Warning for Real Account */}
      {insufficientRealBalance && (
        <div className="flex flex-col gap-3 p-4 rounded-xl bg-warning/10 border border-warning/30 mb-4">
          <div className="flex items-start gap-2">
            <Wallet className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-warning">Deposit Required</p>
              <p className="text-xs text-warning/80 mt-0.5">
                Your real account balance is $0.00. Please deposit funds to start live trading.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/wallet')}
            className="w-full py-2.5 rounded-lg bg-warning text-warning-foreground font-semibold text-sm hover:bg-warning/90 transition-colors"
          >
            💰 Deposit Now
          </button>
        </div>
      )}

      {/* Real Money Warning (when has balance) */}
      {!isDemo && balance > 0 && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 mb-4">
          <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-xs text-destructive/90">
            Real money trading. Trade responsibly.
          </p>
        </div>
      )}

      {/* Balance Card - Enhanced */}
      <div className={`p-3 lg:p-4 rounded-xl mb-4 lg:mb-6 transition-all duration-300 ${
        isDemo 
          ? 'bg-primary/10 border border-primary/20' 
          : 'bg-success/10 border border-success/20'
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs lg:text-sm text-muted-foreground mb-1">Available Balance</p>
            <p className={`text-xl lg:text-2xl font-bold font-mono ${isDemo ? 'text-primary' : 'text-success'}`}>
              ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
            isDemo 
              ? 'bg-primary/20 text-primary' 
              : 'bg-success/20 text-success'
          }`}>
            {isDemo ? (
              <>
                <Sparkles className="w-3 h-3" />
                DEMO
              </>
            ) : (
              <>
                <CircleDollarSign className="w-3 h-3" />
                LIVE
              </>
            )}
          </div>
        </div>
        <p className={`text-xs mt-2 ${isDemo ? 'text-primary/70' : 'text-success/70'}`}>
          {isDemo ? '🎮 Practice with virtual money' : '💵 Trading with real balance'}
        </p>
      </div>

      {/* Asset Info */}
      {selectedMarket && (
        <div className="p-3 lg:p-4 rounded-xl bg-secondary/30 border border-border/50 mb-4 lg:mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 lg:gap-3">
              <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center ${
                selectedMarket.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
              }`}>
                <span className="font-bold text-xs lg:text-sm">{selectedMarket.symbol.split('/')[0].slice(0, 3)}</span>
              </div>
              <div>
                <p className="font-semibold text-sm lg:text-base text-foreground">{selectedMarket.symbol}</p>
                <p className="text-[10px] lg:text-xs text-muted-foreground">{selectedMarket.name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono font-semibold text-base lg:text-lg text-foreground">
                {selectedMarket.current_price >= 1000 
                  ? `$${selectedMarket.current_price.toFixed(2)}` 
                  : selectedMarket.current_price.toFixed(5)}
              </p>
              <p className="text-xs text-success flex items-center justify-end gap-1">
                <Percent className="w-3 h-3" />
                {selectedMarket.profit_percentage}% profit
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Amount Input with +/- buttons */}
      <div className="mb-4">
        <label className="text-xs lg:text-sm text-muted-foreground mb-2 block">Trade Amount</label>
        <div className="flex items-center gap-2">
          <button
            onClick={() => adjustAmount(-10)}
            disabled={!canTrade}
            className="w-11 h-11 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors touch-target disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="relative flex-1">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="number"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="pl-9 text-center text-lg font-mono bg-secondary/50 border-border/50 h-11"
              min="1"
              step="1"
              disabled={!canTrade}
            />
          </div>
          <button
            onClick={() => adjustAmount(10)}
            disabled={!canTrade}
            className="w-11 h-11 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors touch-target disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        
        {/* Quick Amount Buttons */}
        <div className="flex flex-wrap gap-1.5 lg:gap-2 mt-3">
          {quickAmounts.map((a) => (
            <button
              key={a}
              onClick={() => handleAmountChange(a.toString())}
              disabled={!canTrade}
              className={`flex-1 min-w-[60px] px-2 py-2 rounded-lg text-xs lg:text-sm font-medium transition-all touch-target disabled:opacity-50 disabled:cursor-not-allowed ${
                amount === a.toString() 
                  ? 'bg-primary/20 text-primary border border-primary/30' 
                  : 'bg-secondary/50 text-muted-foreground hover:text-foreground active:bg-secondary'
              }`}
            >
              ${a}
            </button>
          ))}
        </div>
      </div>

      {/* Expiry Selection */}
      <div className="mb-4 lg:mb-6">
        <label className="text-xs lg:text-sm text-muted-foreground mb-2 flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Expiry Time
        </label>
        <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
          {expiryOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedExpiry(option)}
              disabled={!canTrade}
              className={`p-2 lg:p-2.5 rounded-lg text-xs lg:text-sm font-medium transition-all touch-target disabled:opacity-50 disabled:cursor-not-allowed ${
                selectedExpiry.value === option.value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-secondary/50 text-muted-foreground hover:text-foreground active:bg-secondary'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Profit Preview */}
      <div className="p-3 lg:p-4 rounded-xl bg-success/10 border border-success/20 mb-4 lg:mb-6">
        <div className="flex items-center justify-between">
          <span className="text-xs lg:text-sm text-muted-foreground">Potential Profit</span>
          <span className="text-base lg:text-lg font-bold font-mono text-success">
            +${profitAmount.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Trading Buttons - Hidden on mobile (shown as sticky) */}
      <div className="hidden lg:grid grid-cols-2 gap-4">
        <Button
          variant="default"
          size="lg"
          onClick={() => handleTrade('call')}
          className="h-16 flex flex-col gap-1 bg-success hover:bg-success/90 text-white disabled:opacity-50"
          disabled={!selectedMarket || !canTrade}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-lg font-bold">CALL</span>
          <span className="text-xs opacity-80">Higher</span>
        </Button>
        <Button
          variant="default"
          size="lg"
          onClick={() => handleTrade('put')}
          className="h-16 flex flex-col gap-1 bg-destructive hover:bg-destructive/90 text-white disabled:opacity-50"
          disabled={!selectedMarket || !canTrade}
        >
          <TrendingDown className="w-5 h-5" />
          <span className="text-lg font-bold">PUT</span>
          <span className="text-xs opacity-80">Lower</span>
        </Button>
      </div>
    </div>
  );
};

export default TradingPanel;
