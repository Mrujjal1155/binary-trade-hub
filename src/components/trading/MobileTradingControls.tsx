import React, { useState, useCallback, useMemo } from 'react';
import { TrendingUp, TrendingDown, Wallet, Timer, DollarSign, Zap, Loader2 } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import TimeTimerSelector from './TimeTimerSelector';
import AmountSelector from './AmountSelector';

interface MobileTradingControlsProps {
  amount: string;
  onAmountChange: (amount: string) => void;
}

const MobileTradingControls: React.FC<MobileTradingControlsProps> = React.memo(({
  amount,
  onAmountChange,
}) => {
  const { selectedMarket, isDemo, selectedExpiry, placeTrade } = useTrading();
  const { wallet } = useAuth();
  const navigate = useNavigate();
  const { playTradeOpenSound } = useTradeSounds();
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const marketSymbol = selectedMarket?.symbol;
  const profitPercentage = selectedMarket?.profit_percentage || 85;
  const hasMarket = !!selectedMarket;
  const profitAmount = useMemo(() => parseFloat(amount) * profitPercentage / 100, [amount, profitPercentage]);
  const totalPayout = useMemo(() => parseFloat(amount) + profitAmount, [amount, profitAmount]);

  const canTrade = isDemo || balance > 0;
  const insufficientRealBalance = !isDemo && balance === 0;

  const handleTrade = useCallback(async (direction: 'call' | 'put') => {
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

    setIsPlacingTrade(direction);
    playTradeOpenSound();
    
    const directionEmoji = direction === 'call' ? '📈' : '📉';
    const directionText = direction === 'call' ? 'UP' : 'DOWN';
    const expiryText = selectedExpiry.label;
    toast.success(
      `${directionEmoji} ${directionText} Trade Opening...`,
      {
        description: `$${tradeAmount} • ${marketSymbol || 'Asset'} • ${expiryText}`,
        duration: 2000,
      }
    );

    placeTrade(tradeAmount, direction).catch((error: any) => {
      toast.error(error.message || 'Failed to place trade');
    });
    
    setTimeout(() => {
      setIsPlacingTrade(null);
    }, 300);
  }, [isPlacingTrade, insufficientRealBalance, amount, balance, playTradeOpenSound, selectedExpiry.label, marketSymbol, placeTrade, navigate]);

  return (
    <div className="bg-gradient-to-t from-card via-card to-card/95 border-t border-border/30">
      {/* Deposit Warning for Real Account */}
      {insufficientRealBalance && (
        <button
          onClick={() => navigate('/wallet')}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-warning/20 to-warning/10 text-warning text-sm font-semibold border-b border-warning/20"
        >
          <Wallet className="w-4 h-4" />
          Deposit to Trade Live
        </button>
      )}

      {/* Main Controls Grid - Binolla Style */}
      <div className="px-3 py-3">
        {/* Top Row: Time + Amount + Payout */}
        <div className="flex items-stretch gap-2 mb-3">
          {/* Timer Section */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Timer className="w-3 h-3 text-primary" />
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Time</span>
            </div>
            <TimeTimerSelector className="w-full h-11" />
          </div>

          {/* Amount Section */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-3 h-3 text-primary" />
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Amount</span>
            </div>
            <AmountSelector
              amount={amount}
              onAmountChange={onAmountChange}
              disabled={!canTrade}
            />
          </div>

          {/* Payout Section */}
          <div className="w-24 flex-shrink-0">
            <div className="flex items-center gap-1.5 mb-1.5 justify-center">
              <Zap className="w-3 h-3 text-success" />
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Payout</span>
            </div>
            <div className="h-11 rounded-xl bg-gradient-to-br from-success/15 to-success/5 border border-success/30 flex flex-col items-center justify-center px-2">
              <span className="font-mono font-bold text-base text-success leading-none">
                +{profitPercentage}%
              </span>
              <span className="font-mono text-[10px] text-success/70 leading-none mt-0.5">
                ${totalPayout.toFixed(0)}
              </span>
            </div>
          </div>
        </div>

        {/* Trading Buttons - IQ Option / Binolla Style */}
        <div className="grid grid-cols-2 gap-2">
          {/* PUT / DOWN Button */}
          <button
            onClick={() => handleTrade('put')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-xl py-2.5 flex flex-col items-center justify-center gap-0 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
            style={{
              background: 'linear-gradient(180deg, hsl(0 75% 55%) 0%, hsl(0 75% 45%) 100%)',
              boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-0 group-hover:opacity-100 group-active:opacity-0 transition-opacity duration-75" />
            {isPlacingTrade === 'put' ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <TrendingDown className="w-5 h-5 text-white drop-shadow-sm" />
            )}
            <span className="text-base font-black text-white tracking-tight drop-shadow-sm">DOWN</span>
            <span className="text-[9px] font-medium text-white/70 uppercase tracking-wider">Sell / Put</span>
          </button>

          {/* CALL / UP Button */}
          <button
            onClick={() => handleTrade('call')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-xl py-2.5 flex flex-col items-center justify-center gap-0 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
            style={{
              background: 'linear-gradient(180deg, hsl(145 75% 50%) 0%, hsl(145 75% 40%) 100%)',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent opacity-0 group-hover:opacity-100 group-active:opacity-0 transition-opacity duration-75" />
            {isPlacingTrade === 'call' ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <TrendingUp className="w-5 h-5 text-white drop-shadow-sm" />
            )}
            <span className="text-base font-black text-white tracking-tight drop-shadow-sm">UP</span>
            <span className="text-[9px] font-medium text-white/70 uppercase tracking-wider">Buy / Call</span>
          </button>
        </div>
      </div>
    </div>
  );
});

MobileTradingControls.displayName = 'MobileTradingControls';

export default MobileTradingControls;
