import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { TrendingUp, TrendingDown, Wallet, Loader2, CheckCircle2, Ban } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useTradeSounds } from '@/hooks/useTradeSounds';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';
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
  const { currentLevel } = useCurrentAccountLevel();
  const navigate = useNavigate();
  const { playTradeOpenSound } = useTradeSounds();
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);
  const [tradeNotification, setTradeNotification] = useState<{
    direction: 'call' | 'put';
    amount: number;
    symbol: string;
    expiry: string;
  } | null>(null);

  // Extract stable values from selectedMarket to avoid re-renders on price ticks
  const marketSymbol = selectedMarket?.symbol;
  const baseProfitPercentage = selectedMarket?.profit_percentage || 85;
  const isMarketActive = selectedMarket?.is_active !== false;
  const hasMarket = !!selectedMarket;

  // Auto-dismiss notification
  useEffect(() => {
    if (tradeNotification) {
      const timer = setTimeout(() => setTradeNotification(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [tradeNotification]);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const bonusPercentage = (!isDemo && currentLevel?.bonus_percentage) ? currentLevel.bonus_percentage : 0;
  const profitPercentage = baseProfitPercentage + bonusPercentage;
  const profitAmount = useMemo(() => parseFloat(amount) * profitPercentage / 100, [amount, profitPercentage]);
  const totalPayout = useMemo(() => parseFloat(amount) + profitAmount, [amount, profitAmount]);

  const canTrade = (isDemo || balance > 0) && isMarketActive;
  const insufficientRealBalance = !isDemo && balance === 0;

  const handleTrade = useCallback(async (direction: 'call' | 'put') => {
    if (isPlacingTrade) return;
    if (!isMarketActive) {
      toast.error('This market is currently closed');
      return;
    }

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
    
    const expiryText = selectedExpiry.label;
    
    // Show inline notification
    setTradeNotification({
      direction,
      amount: tradeAmount,
      symbol: marketSymbol || 'Asset',
      expiry: expiryText,
    });

    try {
      await placeTrade(tradeAmount, direction);
    } catch (error: any) {
      toast.error(error.message || 'Failed to place trade');
    } finally {
      setIsPlacingTrade(null);
    }
  }, [isPlacingTrade, insufficientRealBalance, amount, balance, playTradeOpenSound, selectedExpiry.label, marketSymbol, placeTrade, navigate, isMarketActive]);

  return (
    <div className="bg-card border-t border-border/30">
      {/* Inline Trade Notification */}
      {tradeNotification && (
        <div className={`flex items-center gap-2.5 px-3 py-2 border-b transition-all duration-300 animate-in slide-in-from-bottom-2 ${
          tradeNotification.direction === 'call'
            ? 'bg-success/10 border-success/25'
            : 'bg-destructive/10 border-destructive/25'
        }`}>
          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
            tradeNotification.direction === 'call' ? 'text-success' : 'text-destructive'
          }`} />
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold ${
              tradeNotification.direction === 'call' ? 'text-success' : 'text-destructive'
            }`}>
              {tradeNotification.direction === 'call' ? <><TrendingUp className="w-3.5 h-3.5 inline mr-0.5" /> UP</> : <><TrendingDown className="w-3.5 h-3.5 inline mr-0.5" /> DOWN</>} Trade Opening…
            </p>
            <p className="text-[10px] text-muted-foreground">
              ${tradeNotification.amount} • {tradeNotification.symbol} • {tradeNotification.expiry}
            </p>
          </div>
        </div>
      )}

      {/* Market Closed Warning */}
      {!isMarketActive && (
        <div className="w-full flex items-center justify-center gap-2 py-2 bg-destructive/10 text-destructive text-xs font-bold border-b border-destructive/25 uppercase tracking-wider">
          <Ban className="w-3.5 h-3.5" /> Market Closed
        </div>
      )}

      {/* Deposit Warning for Real Account */}
      {insufficientRealBalance && isMarketActive && (
        <button
          onClick={() => navigate('/wallet')}
          className="w-full flex items-center justify-center gap-2 py-1.5 bg-warning/10 text-warning text-xs font-bold border-b border-warning/25 hover:bg-warning/15 transition-colors uppercase tracking-wider"
        >
          <Wallet className="w-3.5 h-3.5" />
          Deposit to Trade Live
        </button>
      )}

      {/* Compact Controls */}
      <div className="px-2.5 py-2 space-y-2">
        {/* Time | Investment | Payout - Single Horizontal Bar (TOP) */}
        <div className="rounded-md overflow-hidden bg-muted/15 border border-border/30">
          <div className="grid grid-cols-[1fr_1.3fr_72px] items-center border-b border-border/30 bg-muted/10">
            <span className="text-[9px] text-muted-foreground/70 uppercase font-bold tracking-widest text-center py-1">Time</span>
            <span className="text-[9px] text-muted-foreground/70 uppercase font-bold tracking-widest text-center py-1 border-x border-border/30">Investment</span>
            <span className="text-[9px] text-muted-foreground/70 uppercase font-bold tracking-widest text-center py-1">Payout</span>
          </div>
          <div className="grid grid-cols-[1fr_1.3fr_72px] items-center">
            <div className="min-w-0">
              <TimeTimerSelector className="w-full h-10 touch-manipulation" />
            </div>
            <div className="min-w-0 border-x border-border/30">
              <AmountSelector
                amount={amount}
                onAmountChange={onAmountChange}
                disabled={!canTrade}
                className="h-10 px-1"
              />
            </div>
            <div className="flex items-center justify-center h-10">
              <span className="font-mono font-bold text-sm text-success tabular-nums">
                {bonusPercentage > 0 ? `${baseProfitPercentage}+${bonusPercentage}%` : `+${profitPercentage}%`}
              </span>
            </div>
          </div>
        </div>

        {/* Trading Buttons (BOTTOM) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => handleTrade('put')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="relative overflow-hidden rounded-md py-2.5 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.97] bg-destructive text-destructive-foreground hover:brightness-110 shadow-[0_2px_10px_hsl(var(--destructive)/0.25)]"
          >
            {isPlacingTrade === 'put' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="text-sm font-black tracking-wider uppercase">Down</span>
          </button>

          <button
            onClick={() => handleTrade('call')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="relative overflow-hidden rounded-md py-2.5 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.97] bg-success text-success-foreground hover:brightness-110 shadow-[0_2px_10px_hsl(var(--success)/0.25)]"
          >
            {isPlacingTrade === 'call' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TrendingUp className="w-4 h-4" />
            )}
            <span className="text-sm font-black tracking-wider uppercase">Up</span>
          </button>
        </div>
      </div>
    </div>
  );
});

MobileTradingControls.displayName = 'MobileTradingControls';

export default MobileTradingControls;
