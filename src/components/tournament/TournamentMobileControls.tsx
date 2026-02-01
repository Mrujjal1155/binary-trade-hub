import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Trophy, Timer } from 'lucide-react';
import { useTournamentTrading } from '@/contexts/TournamentTradingContext';
import { toast } from 'sonner';
import { 
  Drawer, 
  DrawerContent, 
  DrawerHeader, 
  DrawerTitle, 
  DrawerTrigger 
} from '@/components/ui/drawer';

interface TournamentMobileControlsProps {
  amount: string;
  onAmountChange: (amount: string) => void;
}

const TournamentMobileControls: React.FC<TournamentMobileControlsProps> = ({
  amount,
  onAmountChange,
}) => {
  const { 
    selectedMarket, 
    tournament, 
    participant, 
    expiryOptions,
    selectedExpiry, 
    setSelectedExpiry,
    placeTournamentTrade 
  } = useTournamentTrading();
  const [isExpiryOpen, setIsExpiryOpen] = useState(false);

  // Use tournament initial balance as fallback if participant data not loaded yet
  const balance = participant?.tournament_balance ?? tournament?.initial_balance ?? 0;
  const payoutPercentage = tournament?.fixed_payout_percentage ?? 85;
  const profitAmount = parseFloat(amount || '0') * payoutPercentage / 100;

  const quickAmounts = [10, 25, 50, 100, 250, 500];

  const handleTrade = async (direction: 'call' | 'put') => {
    const tradeAmount = parseFloat(amount);
    
    if (isNaN(tradeAmount) || tradeAmount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (tradeAmount > balance) {
      toast.error('Insufficient tournament balance');
      return;
    }

    if (tradeAmount < 1) {
      toast.error('Minimum trade amount is $1');
      return;
    }

    try {
      await placeTournamentTrade(tradeAmount, direction);
      const directionEmoji = direction === 'call' ? '📈' : '📉';
      const directionText = direction === 'call' ? 'UP' : 'DOWN';
      toast.success(
        `${directionEmoji} Tournament Trade: ${directionText}!`,
        {
          description: `$${tradeAmount} • ${selectedMarket?.symbol || 'Asset'} • ${selectedExpiry.label}`,
          duration: 3000,
        }
      );
    } catch (error: any) {
      toast.error(error.message || 'Failed to place trade');
    }
  };

  return (
    <div className="bg-card border-t border-primary/30">
      {/* Tournament Balance Indicator */}
      <div className="flex items-center justify-center py-2 border-b border-border/30">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30">
          <Trophy className="w-3.5 h-3.5 text-primary" />
          <span className="font-bold text-sm text-foreground">
            ${balance.toLocaleString()}
          </span>
          <span className="text-xs text-muted-foreground">Tournament</span>
        </div>
      </div>

      {/* Controls Row */}
      <div className="px-3 py-2 flex items-center gap-2">
        {/* Expiry Selector */}
        <Drawer open={isExpiryOpen} onOpenChange={setIsExpiryOpen}>
          <DrawerTrigger asChild>
            <button className="flex-1 h-10 px-3 rounded-lg bg-secondary border border-border flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Timer className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  {selectedExpiry.label}
                </span>
              </div>
            </button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Select Expiry Time</DrawerTitle>
            </DrawerHeader>
            <div className="p-4 grid grid-cols-2 gap-2">
              {expiryOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setSelectedExpiry(option);
                    setIsExpiryOpen(false);
                  }}
                  className={`p-4 rounded-xl border transition-colors ${
                    selectedExpiry.value === option.value
                      ? 'bg-primary/20 border-primary text-primary'
                      : 'bg-secondary border-border text-foreground hover:border-primary/50'
                  }`}
                >
                  <span className="font-semibold">{option.label}</span>
                </button>
              ))}
            </div>
          </DrawerContent>
        </Drawer>

        {/* Amount Input */}
        <div className="flex-1">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
              className="w-full h-10 pl-7 pr-3 rounded-lg bg-secondary border border-border text-foreground font-mono font-bold text-center focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Payout Display */}
        <div className="w-20">
          <div className="h-10 px-2 rounded-lg bg-success/10 border border-success/30 flex items-center justify-center">
            <span className="font-mono font-bold text-sm text-success">
              +${profitAmount.toFixed(0)}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Amount Buttons */}
      <div className="px-3 py-2 flex gap-2 overflow-x-auto scrollbar-hide">
        {quickAmounts.map((quickAmount) => (
          <button
            key={quickAmount}
            onClick={() => onAmountChange(quickAmount.toString())}
            disabled={quickAmount > balance}
            className={`flex-shrink-0 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              parseFloat(amount) === quickAmount
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary border border-border text-foreground hover:border-primary/50'
            } disabled:opacity-50`}
          >
            ${quickAmount}
          </button>
        ))}
      </div>

      {/* Trading Buttons */}
      <div className="px-3 pb-3 grid grid-cols-2 gap-3">
        {/* PUT / DOWN Button */}
        <button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket}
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
          disabled={!selectedMarket}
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

export default TournamentMobileControls;
