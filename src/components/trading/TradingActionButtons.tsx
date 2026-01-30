import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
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

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;

  const handleTrade = async (direction: 'call' | 'put') => {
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
      playTradeOpenSound();
      const directionEmoji = direction === 'call' ? '📈' : '📉';
      const directionText = direction === 'call' ? 'UP' : 'DOWN';
      const expiryText = selectedExpiry?.label || '1m';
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

  return (
    <div className="px-4 py-3 bg-card border-t border-border/50 lg:hidden">
      <div className="grid grid-cols-2 gap-3">
        {/* Down Button */}
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket}
          className="relative overflow-hidden rounded-2xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition-all duration-200 text-white font-bold group"
          style={{
            background: 'linear-gradient(135deg, hsl(0 72% 51%) 0%, hsl(0 72% 40%) 100%)',
            boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
          }}
        >
          <TrendingDown className="w-7 h-7 group-active:scale-90 transition-transform" />
          <span className="text-xl">Down</span>
          <div className="absolute inset-0 bg-white/10 opacity-0 group-active:opacity-100 transition-opacity" />
        </button>

        {/* Up Button */}
        <button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket}
          className="relative overflow-hidden rounded-2xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition-all duration-200 text-white font-bold group"
          style={{
            background: 'linear-gradient(135deg, hsl(142 71% 45%) 0%, hsl(142 71% 35%) 100%)',
            boxShadow: '0 4px 15px rgba(34, 197, 94, 0.4)',
          }}
        >
          <TrendingUp className="w-7 h-7 group-active:scale-90 transition-transform" />
          <span className="text-xl">Up</span>
          <div className="absolute inset-0 bg-white/10 opacity-0 group-active:opacity-100 transition-opacity" />
        </button>
      </div>
    </div>
  );
};

export default TradingActionButtons;
