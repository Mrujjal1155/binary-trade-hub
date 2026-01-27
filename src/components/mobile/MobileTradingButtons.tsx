import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface MobileTradingButtonsProps {
  amount: string;
}

const MobileTradingButtons: React.FC<MobileTradingButtonsProps> = ({ amount }) => {
  const { selectedMarket, isDemo, selectedExpiry, placeTrade } = useTrading();
  const { wallet } = useAuth();

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const profitAmount = selectedMarket ? (parseFloat(amount) * selectedMarket.profit_percentage / 100) : 0;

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
      toast.success(`${direction.toUpperCase()} trade placed for $${tradeAmount}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to place trade');
    }
  };

  return (
    <div className="fixed bottom-[120px] left-0 right-0 z-40 lg:hidden px-4">
      <div className="glass-card-solid p-3 shadow-2xl">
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
            disabled={!selectedMarket}
            className="btn-trading-up rounded-xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition-all duration-200"
          >
            <TrendingUp className="w-6 h-6" />
            <span className="text-lg font-bold">UP</span>
            <span className="text-[10px] opacity-80">Higher</span>
          </button>
          <button
            onClick={() => handleTrade('put')}
            disabled={!selectedMarket}
            className="btn-trading-down rounded-xl py-4 flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition-all duration-200"
          >
            <TrendingDown className="w-6 h-6" />
            <span className="text-lg font-bold">DOWN</span>
            <span className="text-[10px] opacity-80">Lower</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileTradingButtons;
