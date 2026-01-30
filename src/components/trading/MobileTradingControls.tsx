import React from 'react';
import { Minus, Plus, Clock, TrendingUp, TrendingDown, Wallet, Sparkles, CircleDollarSign } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface MobileTradingControlsProps {
  amount: string;
  onAmountChange: (amount: string) => void;
}

const MobileTradingControls: React.FC<MobileTradingControlsProps> = ({
  amount,
  onAmountChange,
}) => {
  const { selectedMarket, isDemo, selectedExpiry, setSelectedExpiry, expiryOptions, placeTrade } = useTrading();
  const { wallet } = useAuth();
  const navigate = useNavigate();

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const profitAmount = selectedMarket 
    ? parseFloat(amount) * (selectedMarket.profit_percentage || 85) / 100 
    : 0;

  const canTrade = isDemo || balance > 0;
  const insufficientRealBalance = !isDemo && balance === 0;

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const newAmount = Math.max(1, current + delta);
    onAmountChange(newAmount.toString());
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

  // Cycle through expiry options
  const cycleExpiry = (direction: 1 | -1) => {
    const currentIndex = expiryOptions.findIndex(e => e.value === selectedExpiry.value);
    const newIndex = (currentIndex + direction + expiryOptions.length) % expiryOptions.length;
    setSelectedExpiry(expiryOptions[newIndex]);
  };

  const formatExpiryTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    return `${mins}m`;
  };

  return (
    <div className="bg-card border-t border-border/50">
      {/* Account Mode Indicator */}
      <div className="flex items-center justify-center py-2 border-b border-border/30">
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
          isDemo 
            ? 'bg-primary/20 text-primary' 
            : 'bg-success/20 text-success'
        }`}>
          {isDemo ? (
            <>
              <Sparkles className="w-3 h-3" />
              DEMO - ${balance.toFixed(2)}
            </>
          ) : (
            <>
              <CircleDollarSign className="w-3 h-3" />
              LIVE - ${balance.toFixed(2)}
            </>
          )}
        </div>
      </div>

      {/* Deposit Warning for Real Account */}
      {insufficientRealBalance && (
        <button
          onClick={() => navigate('/wallet')}
          className="w-full flex items-center justify-center gap-2 py-2 bg-warning/20 text-warning text-sm font-semibold"
        >
          <Wallet className="w-4 h-4" />
          Deposit to Trade Live
        </button>
      )}

      {/* Controls Row */}
      <div className="px-3 py-2 flex items-center gap-2">
        {/* Timer Control */}
        <div className="flex-1">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
            <Clock className="w-3 h-3" />
            <span>Time</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => cycleExpiry(-1)}
              className="w-8 h-9 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex-1 h-9 px-2 rounded-lg bg-secondary/50 flex items-center justify-center">
              <span className="font-mono font-bold text-sm text-foreground">
                {formatExpiryTime(selectedExpiry.value)}
              </span>
            </div>
            <button
              onClick={() => cycleExpiry(1)}
              className="w-8 h-9 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Amount Control */}
        <div className="flex-1">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
            <span>Amount</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => adjustAmount(-10)}
              disabled={!canTrade}
              className="w-8 h-9 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95 disabled:opacity-50"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex-1 h-9 px-2 rounded-lg bg-secondary/50 flex items-center justify-center">
              <span className="font-mono font-bold text-sm text-foreground">
                ${parseFloat(amount).toFixed(0)}
              </span>
            </div>
            <button
              onClick={() => adjustAmount(10)}
              disabled={!canTrade}
              className="w-8 h-9 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95 disabled:opacity-50"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Payout Display */}
        <div className="w-20">
          <div className="text-[10px] text-muted-foreground mb-1 text-center">Payout</div>
          <div className="h-9 px-2 rounded-lg bg-success/10 border border-success/30 flex items-center justify-center">
            <span className="font-mono font-bold text-sm text-success">
              +${profitAmount.toFixed(0)}
            </span>
          </div>
        </div>
      </div>

      {/* Trading Buttons */}
      <div className="px-3 pb-3 grid grid-cols-2 gap-3">
        {/* PUT / DOWN Button */}
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket || !canTrade}
          className="relative overflow-hidden rounded-xl py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 transition-all duration-200 text-white font-bold active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(0 72% 51%) 0%, hsl(0 72% 40%) 100%)',
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
          }}
        >
          <TrendingDown className="w-6 h-6" />
          <span className="text-lg">DOWN</span>
        </button>

        {/* CALL / UP Button */}
        <button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket || !canTrade}
          className="relative overflow-hidden rounded-xl py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 transition-all duration-200 text-white font-bold active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, hsl(142 71% 45%) 0%, hsl(142 71% 35%) 100%)',
            boxShadow: '0 4px 15px rgba(34, 197, 94, 0.4)',
          }}
        >
          <TrendingUp className="w-6 h-6" />
          <span className="text-lg">UP</span>
        </button>
      </div>
    </div>
  );
};

export default MobileTradingControls;
