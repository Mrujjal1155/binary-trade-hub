import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Wallet, Sparkles, CircleDollarSign, Loader2 } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useTradeSounds } from '@/hooks/useTradeSounds';

interface MobileTradingButtonsProps {
  amount: string;
}

const MobileTradingButtons: React.FC<MobileTradingButtonsProps> = ({ amount }) => {
  const { selectedMarket, isDemo, selectedExpiry, placeTrade } = useTrading();
  const { wallet } = useAuth();
  const navigate = useNavigate();
  const { playTradeOpenSound } = useTradeSounds();
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const profitAmount = selectedMarket ? (parseFloat(amount) * selectedMarket.profit_percentage / 100) : 0;
  
  // Check if trading is allowed
  const canTrade = isDemo || balance > 0;
  const insufficientRealBalance = !isDemo && balance === 0;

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

    // INSTANT feedback - set loading state immediately
    setIsPlacingTrade(direction);
    
    // Play sound immediately for instant feedback
    playTradeOpenSound();
    
    // Show toast immediately
    const directionEmoji = direction === 'call' ? '📈' : '📉';
    const directionText = direction === 'call' ? 'UP' : 'DOWN';
    const expiryText = selectedExpiry?.label || '1m';
    toast.success(
      `${directionEmoji} ${directionText} Trade Opening...`,
      {
        description: `$${tradeAmount} • ${selectedMarket?.symbol || 'Asset'} • ${expiryText}`,
        duration: 2000,
      }
    );

    // Execute trade in background - don't await for UI
    placeTrade(tradeAmount, direction).catch((error: any) => {
      toast.error(error.message || 'Failed to place trade');
    });
    
    // Reset loading state after minimal delay for UI feedback
    setTimeout(() => {
      setIsPlacingTrade(null);
    }, 300);
  };

  return (
    <div className="fixed bottom-[120px] left-0 right-0 z-40 lg:hidden px-4">
      <div className="glass-card-solid p-3 shadow-2xl">
        {/* Account Type Badge */}
        <div className="flex items-center justify-center mb-2">
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
            isDemo 
              ? 'bg-primary/20 text-primary' 
              : 'bg-success/20 text-success'
          }`}>
            {isDemo ? (
              <>
                <Sparkles className="w-3 h-3" />
                DEMO MODE
              </>
            ) : (
              <>
                <CircleDollarSign className="w-3 h-3" />
                LIVE MODE
              </>
            )}
          </div>
        </div>

        {/* Insufficient Balance Warning */}
        {insufficientRealBalance && (
          <button
            onClick={() => navigate('/wallet')}
            className="w-full flex items-center justify-center gap-2 py-2.5 mb-3 rounded-lg bg-warning/20 border border-warning/30 text-warning text-sm font-semibold"
          >
            <Wallet className="w-4 h-4" />
            Deposit to Trade Live
          </button>
        )}

        {/* Profit Preview */}
        <div className="flex items-center justify-between mb-3 px-2">
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Amount</p>
            <p className="text-sm font-bold font-mono text-foreground">${amount}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Expiry</p>
            <p className="text-sm font-bold font-mono text-foreground">{selectedExpiry.label}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Profit</p>
            <p className="text-sm font-bold font-mono text-success">+${profitAmount.toFixed(0)}</p>
          </div>
        </div>

        {/* Trading Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => handleTrade('call')}
            disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
            className="btn-trading-up rounded-xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
          >
            {isPlacingTrade === 'call' ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <TrendingUp className="w-6 h-6" />
            )}
            <span className="text-lg font-bold">UP</span>
            <span className="text-[10px] opacity-80">Higher</span>
          </button>
          <button
            onClick={() => handleTrade('put')}
            disabled={!selectedMarket || !canTrade || isPlacingTrade !== null}
            className="btn-trading-down rounded-xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
          >
            {isPlacingTrade === 'put' ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <TrendingDown className="w-6 h-6" />
            )}
            <span className="text-lg font-bold">DOWN</span>
            <span className="text-[10px] opacity-80">Lower</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileTradingButtons;
