import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, TrendingDown, Clock, Percent, DollarSign, Zap } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const TradingPanel: React.FC = () => {
  const { selectedMarket, isDemo, setIsDemo, expiryOptions, selectedExpiry, setSelectedExpiry, placeTrade } = useTrading();
  const { user } = useAuth();
  const [amount, setAmount] = useState('100');
  const [countdown, setCountdown] = useState<number | null>(null);

  const balance = isDemo ? user?.demoBalance || 0 : user?.realBalance || 0;
  const profitAmount = selectedMarket ? (parseFloat(amount) * selectedMarket.profitPercentage / 100) : 0;

  const handleTrade = (direction: 'call' | 'put') => {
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

    placeTrade(tradeAmount, direction);
    toast.success(`${direction.toUpperCase()} trade placed for $${tradeAmount}`);
  };

  const quickAmounts = [10, 25, 50, 100, 250, 500];

  return (
    <div className="glass-card p-6 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Place Trade</h3>
        
        {/* Demo/Real Toggle */}
        <div className="flex items-center gap-2 p-1 rounded-lg bg-secondary/50">
          <button
            onClick={() => setIsDemo(true)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              isDemo ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Demo
          </button>
          <button
            onClick={() => setIsDemo(false)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
              !isDemo ? 'bg-success text-success-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Real
          </button>
        </div>
      </div>

      {/* Balance */}
      <div className="p-4 rounded-xl bg-secondary/50 mb-6">
        <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
        <p className="text-2xl font-bold font-mono text-foreground">
          ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </p>
        <p className={`text-xs mt-1 ${isDemo ? 'text-primary' : 'text-success'}`}>
          {isDemo ? '📊 Demo Account' : '💰 Real Account'}
        </p>
      </div>

      {/* Asset Info */}
      {selectedMarket && (
        <div className="p-4 rounded-xl bg-secondary/30 border border-border/50 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                selectedMarket.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
              }`}>
                <span className="font-bold text-sm">{selectedMarket.symbol.split('/')[0].slice(0, 3)}</span>
              </div>
              <div>
                <p className="font-semibold text-foreground">{selectedMarket.symbol}</p>
                <p className="text-xs text-muted-foreground">{selectedMarket.name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono font-semibold text-lg text-foreground">
                {selectedMarket.currentPrice >= 1000 
                  ? `$${selectedMarket.currentPrice.toFixed(2)}` 
                  : selectedMarket.currentPrice.toFixed(5)}
              </p>
              <p className="text-xs text-success flex items-center gap-1">
                <Percent className="w-3 h-3" />
                {selectedMarket.profitPercentage}% profit
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Amount Input */}
      <div className="mb-4">
        <label className="text-sm text-muted-foreground mb-2 block">Trade Amount</label>
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pl-9 text-lg font-mono bg-secondary/50 border-border/50"
            min="1"
            step="1"
          />
        </div>
        
        {/* Quick Amount Buttons */}
        <div className="flex flex-wrap gap-2 mt-3">
          {quickAmounts.map((a) => (
            <button
              key={a}
              onClick={() => setAmount(a.toString())}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                amount === a.toString() 
                  ? 'bg-primary/20 text-primary border border-primary/30' 
                  : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              ${a}
            </button>
          ))}
        </div>
      </div>

      {/* Expiry Selection */}
      <div className="mb-6">
        <label className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Expiry Time
        </label>
        <div className="grid grid-cols-3 gap-2">
          {expiryOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedExpiry(option)}
              className={`p-2 rounded-lg text-sm font-medium transition-all ${
                selectedExpiry.value === option.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Profit Preview */}
      <div className="p-4 rounded-xl bg-success/10 border border-success/20 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Potential Profit</span>
          <span className="text-lg font-bold font-mono text-success">
            +${profitAmount.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Trading Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <Button
          variant="tradingUp"
          size="lg"
          onClick={() => handleTrade('call')}
          className="h-16 flex flex-col gap-1"
          disabled={!selectedMarket}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-lg font-bold">CALL</span>
          <span className="text-xs opacity-80">Higher</span>
        </Button>
        <Button
          variant="tradingDown"
          size="lg"
          onClick={() => handleTrade('put')}
          className="h-16 flex flex-col gap-1"
          disabled={!selectedMarket}
        >
          <TrendingDown className="w-5 h-5" />
          <span className="text-lg font-bold">PUT</span>
          <span className="text-xs opacity-80">Lower</span>
        </Button>
      </div>
    </div>
  );
};

export default TradingPanel;
