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

  // Auto-dismiss notification
  useEffect(() => {
    if (tradeNotification) {
      const timer = setTimeout(() => setTradeNotification(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [tradeNotification]);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const marketSymbol = selectedMarket?.symbol;
  const baseProfitPercentage = selectedMarket?.profit_percentage || 85;
  const bonusPercentage = (!isDemo && currentLevel?.bonus_percentage) ? currentLevel.bonus_percentage : 0;
  const profitPercentage = baseProfitPercentage + bonusPercentage;
  const hasMarket = !!selectedMarket;
  const profitAmount = useMemo(() => parseFloat(amount) * profitPercentage / 100, [amount, profitPercentage]);
  const totalPayout = useMemo(() => parseFloat(amount) + profitAmount, [amount, profitAmount]);

  const isMarketActive = selectedMarket?.is_active !== false;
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
    
    const directionText = direction === 'call' ? 'UP' : 'DOWN';
    const expiryText = selectedExpiry.label;
    
    // Show inline notification instead of sonner toast
    setTradeNotification({
      direction,
      amount: tradeAmount,
      symbol: marketSymbol || 'Asset',
      expiry: expiryText,
    });

    placeTrade(tradeAmount, direction).catch((error: any) => {
      toast.error(error.message || 'Failed to place trade');
    });
    
    setTimeout(() => {
      setIsPlacingTrade(null);
    }, 300);
  }, [isPlacingTrade, insufficientRealBalance, amount, balance, playTradeOpenSound, selectedExpiry.label, marketSymbol, placeTrade, navigate]);

  return (
    <div className="bg-card border-t border-border/30">
      {/* Inline Trade Notification */}
      {tradeNotification && (
        <div className={`flex items-center gap-2.5 px-3 py-2 border-b transition-all duration-300 animate-in slide-in-from-bottom-2 ${
          tradeNotification.direction === 'call'
            ? 'bg-success/10 border-success/20'
            : 'bg-destructive/10 border-destructive/20'
        }`}>
          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
            tradeNotification.direction === 'call' ? 'text-success' : 'text-destructive'
          }`} />
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold ${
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

      {/* Market Closed Warning */}
      {!isMarketActive && (
        <div className="w-full flex items-center justify-center gap-2 py-2 bg-destructive/15 text-destructive text-xs font-bold border-b border-destructive/20">
          <Ban className="w-3.5 h-3.5" /> Market Closed
        </div>
      )}

      {/* Deposit Warning for Real Account */}
      {insufficientRealBalance && isMarketActive && (
        <button
          onClick={() => navigate('/wallet')}
          className="w-full flex items-center justify-center gap-2 py-1.5 bg-gradient-to-r from-warning/20 to-warning/10 text-warning text-xs font-semibold border-b border-warning/20"
        >
          <Wallet className="w-3.5 h-3.5" />
          Deposit to Trade Live
        </button>
      )}

      {/* Compact Controls */}
      <div className="px-2.5 py-2 space-y-2">
        {/* Time | Investment | Payout - Single Horizontal Bar (TOP) */}
        <div className="rounded-xl overflow-hidden bg-muted">
          <div className="flex items-center border-b border-border/10">
            <span className="flex-1 text-[9px] text-muted-foreground/50 uppercase font-semibold tracking-widest text-center py-1">Time</span>
            <span className="flex-[1.3] text-[9px] text-muted-foreground/50 uppercase font-semibold tracking-widest text-center py-1">Investment</span>
            <span className="w-[72px] text-[9px] text-muted-foreground/50 uppercase font-semibold tracking-widest text-center py-1">Payout</span>
          </div>
          <div className="flex items-center">
            <div className="flex-1 min-w-0 border-r border-border/10">
              <TimeTimerSelector className="w-full h-10 touch-manipulation" />
            </div>
            <div className="flex-[1.3] min-w-0 border-r border-border/10">
              <AmountSelector
                amount={amount}
                onAmountChange={onAmountChange}
                disabled={!canTrade}
                className="h-10 px-1"
              />
            </div>
            <div className="w-[72px] flex items-center justify-center h-10">
              <span className="font-mono font-bold text-sm text-success">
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
            className="group relative overflow-hidden rounded-xl py-2.5 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
            style={{
              background: 'linear-gradient(180deg, hsl(0 75% 55%) 0%, hsl(0 75% 45%) 100%)',
              boxShadow: '0 3px 10px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            {isPlacingTrade === 'put' ? (
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            ) : (
              <TrendingDown className="w-4 h-4 text-white" />
            )}
            <span className="text-sm font-black text-white tracking-tight">DOWN</span>
          </button>

          <button
            onClick={() => handleTrade('call')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-xl py-2.5 flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
            style={{
              background: 'linear-gradient(180deg, hsl(145 75% 50%) 0%, hsl(145 75% 40%) 100%)',
              boxShadow: '0 3px 10px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255,255,255,0.15)',
            }}
          >
            {isPlacingTrade === 'call' ? (
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            ) : (
              <TrendingUp className="w-4 h-4 text-white" />
            )}
            <span className="text-sm font-black text-white tracking-tight">UP</span>
          </button>
        </div>
      </div>
    </div>
  );
});

MobileTradingControls.displayName = 'MobileTradingControls';

export default MobileTradingControls;
