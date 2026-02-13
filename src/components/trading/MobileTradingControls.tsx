import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { TrendingUp, TrendingDown, Wallet, Loader2, CheckCircle2, Timer, Clock } from 'lucide-react';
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
    
    const directionText = direction === 'call' ? 'UP' : 'DOWN';
    const expiryText = selectedExpiry.label;
    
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
    <div className="bg-card/95 backdrop-blur-md border-t border-border/20">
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
              {tradeNotification.direction === 'call' ? '📈' : '📉'} {tradeNotification.direction === 'call' ? 'UP' : 'DOWN'} Trade Opening...
            </p>
            <p className="text-[10px] text-muted-foreground">
              ${tradeNotification.amount} • {tradeNotification.symbol} • {tradeNotification.expiry}
            </p>
          </div>
        </div>
      )}

      {/* Deposit Warning for Real Account */}
      {insufficientRealBalance && (
        <button
          onClick={() => navigate('/wallet')}
          className="w-full flex items-center justify-center gap-2 py-1.5 bg-gradient-to-r from-warning/20 to-warning/10 text-warning text-xs font-semibold border-b border-warning/20"
        >
          <Wallet className="w-3.5 h-3.5" />
          Deposit to Trade Live
        </button>
      )}

      {/* Main Controls */}
      <div className="px-2.5 py-2 space-y-1.5">
        {/* Trading Buttons Row */}
        <div className="grid grid-cols-2 gap-2">
          {/* PUT / DOWN Button */}
          <button
            onClick={() => handleTrade('put')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-xl py-3 flex flex-col items-center justify-center gap-0.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
            style={{
              background: 'linear-gradient(180deg, hsl(0 72% 52%) 0%, hsl(0 72% 42%) 100%)',
              boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3), inset 0 1px 0 rgba(255,255,255,0.12)',
            }}
          >
            {isPlacingTrade === 'put' ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <>
                <TrendingDown className="w-5 h-5 text-white" />
                <span className="text-[13px] font-black text-white tracking-tight leading-none">DOWN</span>
                <span className="text-[9px] text-white/60 font-medium">Sell / Put</span>
              </>
            )}
          </button>

          {/* CALL / UP Button */}
          <button
            onClick={() => handleTrade('call')}
            disabled={!hasMarket || !canTrade || isPlacingTrade !== null}
            className="group relative overflow-hidden rounded-xl py-3 flex flex-col items-center justify-center gap-0.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-100 active:scale-[0.97]"
            style={{
              background: 'linear-gradient(180deg, hsl(145 72% 46%) 0%, hsl(145 72% 36%) 100%)',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3), inset 0 1px 0 rgba(255,255,255,0.12)',
            }}
          >
            {isPlacingTrade === 'call' ? (
              <Loader2 className="w-5 h-5 text-white animate-spin" />
            ) : (
              <>
                <TrendingUp className="w-5 h-5 text-white" />
                <span className="text-[13px] font-black text-white tracking-tight leading-none">UP</span>
                <span className="text-[9px] text-white/60 font-medium">Buy / Call</span>
              </>
            )}
          </button>
        </div>

        {/* Time | Investment | Payout — Unified Bar */}
        <div className="flex items-stretch gap-1 bg-muted/15 rounded-xl p-1 border border-border/15">
          {/* Time */}
          <div className="flex-1 min-w-0">
            <TimeTimerSelector className="w-full h-[42px] rounded-lg hover:bg-muted/30 transition-colors touch-manipulation" />
          </div>

          {/* Divider */}
          <div className="w-px bg-border/20 my-1" />

          {/* Investment */}
          <div className="flex-1 min-w-0">
            <AmountSelector
              amount={amount}
              onAmountChange={onAmountChange}
              disabled={!canTrade}
              className="h-[42px]"
            />
          </div>

          {/* Divider */}
          <div className="w-px bg-border/20 my-1" />

          {/* Payout */}
          <div className="flex-shrink-0 flex flex-col items-center justify-center px-3 min-w-[60px]">
            <span className="text-[8px] text-muted-foreground/50 uppercase tracking-wider font-medium leading-none">Payout</span>
            <span className="font-mono font-bold text-sm text-success leading-tight">+{profitPercentage}%</span>
          </div>
        </div>
      </div>
    </div>
  );
});

MobileTradingControls.displayName = 'MobileTradingControls';

export default MobileTradingControls;
