import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useTradeSounds } from '@/hooks/useTradeSounds';

interface TradingActionButtonsProps {
  amount: string;
}

const TradingActionButtons: React.FC<TradingActionButtonsProps> = ({ amount }) => {
  const { selectedMarket, isDemo, selectedExpiry, placeTrade } = useTrading();
  const { wallet } = useAuth();
  const { playTradeOpenSound } = useTradeSounds();
  const [isPlacingTrade, setIsPlacingTrade] = useState<'call' | 'put' | null>(null);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;

  const handleTrade = async (direction: 'call' | 'put') => {
    // Prevent double-clicks
    if (isPlacingTrade) return;
    if (selectedMarket?.is_active === false) {
      toast.error('This market is currently closed');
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

    try {
      // Execute trade in background - don't await for UI
      placeTrade(tradeAmount, direction).catch((error: any) => {
        toast.error(error.message || 'Failed to place trade');
      });
      
      // Reset loading state after minimal delay for UI feedback
      setTimeout(() => {
        setIsPlacingTrade(null);
      }, 300);
    } catch (error: any) {
      setIsPlacingTrade(null);
      toast.error(error.message || 'Failed to place trade');
    }
  };

  return (
    <div className="px-4 py-3 bg-card border-t border-border/50 lg:hidden">
      <div className="grid grid-cols-2 gap-3">
        {/* Down Button */}
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket || isPlacingTrade !== null}
          className="relative overflow-hidden rounded-2xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition-all duration-100 text-white font-bold group active:scale-95"
          style={{
            background: 'linear-gradient(135deg, hsl(0 72% 51%) 0%, hsl(0 72% 40%) 100%)',
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
          }}
        >
          {isPlacingTrade === 'put' ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : (
            <TrendingDown className="w-7 h-7" />
          )}
          <span className="text-xl">Down</span>
          <div className="absolute inset-0 bg-white/20 opacity-0 active:opacity-100 transition-opacity duration-75" />
        </button>

        {/* Up Button */}
        <button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket || isPlacingTrade !== null}
          className="relative overflow-hidden rounded-2xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition-all duration-100 text-white font-bold group active:scale-95"
          style={{
            background: 'linear-gradient(135deg, hsl(142 71% 45%) 0%, hsl(142 71% 35%) 100%)',
            boxShadow: '0 4px 15px rgba(34, 197, 94, 0.4)',
          }}
        >
          {isPlacingTrade === 'call' ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : (
            <TrendingUp className="w-7 h-7" />
          )}
          <span className="text-xl">Up</span>
          <div className="absolute inset-0 bg-white/20 opacity-0 active:opacity-100 transition-opacity duration-75" />
        </button>
      </div>
    </div>
  );
};

export default TradingActionButtons;
