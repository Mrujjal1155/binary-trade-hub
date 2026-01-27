import React from 'react';
import { Minus, Plus, ArrowLeftRight, Clock } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';

interface TradingSettingsPanelProps {
  amount: string;
  onAmountChange: (amount: string) => void;
}

const TradingSettingsPanel: React.FC<TradingSettingsPanelProps> = ({
  amount,
  onAmountChange,
}) => {
  const { selectedMarket, selectedExpiry, setSelectedExpiry, expiryOptions } = useTrading();

  const adjustAmount = (delta: number) => {
    const current = parseFloat(amount) || 0;
    const newAmount = Math.max(1, current + delta);
    onAmountChange(newAmount.toString());
  };

  const profitAmount = selectedMarket 
    ? parseFloat(amount) * selectedMarket.profit_percentage / 100 
    : 0;

  // Format expiry time for display
  const formatExpiryTime = (seconds: number): string => {
    if (seconds < 60) return `00:${seconds.toString().padStart(2, '0')}`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Cycle through expiry options
  const cycleExpiry = (direction: 1 | -1) => {
    const currentIndex = expiryOptions.findIndex(e => e.value === selectedExpiry.value);
    const newIndex = (currentIndex + direction + expiryOptions.length) % expiryOptions.length;
    setSelectedExpiry(expiryOptions[newIndex]);
  };

  return (
    <div className="px-4 py-3 bg-card border-t border-border/50">
      <div className="flex items-center gap-3">
        {/* Timer Input */}
        <div className="flex-1">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
            <Clock className="w-3 h-3" />
            <span>Time</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => cycleExpiry(-1)}
              className="w-8 h-10 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex-1 h-10 px-3 rounded-lg bg-secondary/50 flex items-center justify-center">
              <span className="font-mono font-bold text-sm text-foreground">
                {formatExpiryTime(selectedExpiry.value)}
              </span>
            </div>
            <button
              onClick={() => cycleExpiry(1)}
              className="w-8 h-10 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Swap Button */}
        <button className="w-10 h-10 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors mt-4">
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        {/* Investment Input */}
        <div className="flex-1">
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
            <span>Investment</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => adjustAmount(-10)}
              className="w-8 h-10 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <div className="flex-1 h-10 px-3 rounded-lg bg-secondary/50 flex items-center justify-center">
              <span className="font-mono font-bold text-sm text-foreground">
                ${parseFloat(amount).toFixed(0)}
              </span>
            </div>
            <button
              onClick={() => adjustAmount(10)}
              className="w-8 h-10 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Payout Display */}
        <div className="text-right mt-4">
          <div className="text-[10px] text-muted-foreground mb-1">Payout</div>
          <div className="px-3 py-2 rounded-lg bg-success/10 border border-success/20">
            <span className="font-mono font-bold text-sm text-success">
              +${(parseFloat(amount) + profitAmount).toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TradingSettingsPanel;
