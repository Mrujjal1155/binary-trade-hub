import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Trophy, Timer, Target, ChevronDown, RefreshCw, Loader2 } from 'lucide-react';
import { useTournamentTrading } from '@/contexts/TournamentTradingContext';
import { useRebuyTournament } from '@/hooks/useTournaments';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const TournamentTradingPanel: React.FC = () => {
  const { 
    tournament,
    participant,
    markets,
    selectedMarket, 
    setSelectedMarket,
    expiryOptions,
    selectedExpiry, 
    setSelectedExpiry,
    placeTournamentTrade 
  } = useTournamentTrading();
  const [amount, setAmount] = useState('100');
  const rebuyMutation = useRebuyTournament();

  const balance = participant?.tournament_balance || 0;
  const profitAmount = tournament 
    ? parseFloat(amount) * tournament.fixed_payout_percentage / 100 
    : 0;

  const quickAmounts = [10, 25, 50, 100, 250, 500, 1000];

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

  if (!tournament || !participant) return null;

  return (
    <div className="glass-card p-4 space-y-4">
      {/* Tournament Info Header */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30">
        <div className="flex items-center gap-3 mb-3">
          <Trophy className="w-8 h-8 text-primary" />
          <div>
            <h3 className="font-bold text-foreground">{tournament.name}</h3>
            <p className="text-sm text-muted-foreground">Tournament Trading</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="p-2 rounded-lg bg-card/50">
            <p className="text-xs text-muted-foreground">Balance</p>
            <p className="font-mono font-bold text-foreground">${balance.toLocaleString()}</p>
          </div>
          <div className="p-2 rounded-lg bg-card/50">
            <p className="text-xs text-muted-foreground">Profit/Loss</p>
            <p className={`font-mono font-bold ${participant.total_profit >= 0 ? 'text-success' : 'text-destructive'}`}>
              {participant.total_profit >= 0 ? '+' : ''}${participant.total_profit.toLocaleString()}
            </p>
          </div>
          </div>
          <div className="mt-3">
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => tournament && rebuyMutation.mutate(tournament.id)}
              disabled={rebuyMutation.isPending}
            >
              {rebuyMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              )}
              Re-Buy (Reset Balance)
            </Button>
          </div>
        </div>
      {/* Asset Selector */}
      <div>
        <label className="text-sm text-muted-foreground mb-2 block">Asset</label>
        <Select
          value={selectedMarket?.id}
          onValueChange={(value) => {
            const market = markets.find(m => m.id === value);
            if (market) setSelectedMarket(market);
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select asset">
              {selectedMarket && (
                <div className="flex items-center gap-2">
                  <span>{selectedMarket.symbol}</span>
                  <span className="text-success text-sm">{tournament.fixed_payout_percentage}%</span>
                </div>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {markets.map((market) => (
              <SelectItem key={market.id} value={market.id}>
                <div className="flex items-center justify-between w-full gap-4">
                  <span>{market.symbol}</span>
                  <span className="text-muted-foreground">{market.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Expiry Selector */}
      <div>
        <label className="text-sm text-muted-foreground mb-2 block flex items-center gap-1">
          <Timer className="w-4 h-4" />
          Expiry Time
        </label>
        <div className="grid grid-cols-4 gap-2">
          {expiryOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedExpiry(option)}
              className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                selectedExpiry.value === option.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground hover:bg-secondary/80'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Amount Input */}
      <div>
        <label className="text-sm text-muted-foreground mb-2 block">Amount</label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-lg">$</span>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full h-14 pl-10 pr-4 rounded-xl bg-secondary border border-border text-foreground font-mono font-bold text-2xl text-center focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        
        {/* Quick Amounts */}
        <div className="flex flex-wrap gap-2 mt-2">
          {quickAmounts.map((quickAmount) => (
            <button
              key={quickAmount}
              onClick={() => setAmount(quickAmount.toString())}
              disabled={quickAmount > balance}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                parseFloat(amount) === quickAmount
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/50 text-foreground hover:bg-secondary'
              } disabled:opacity-50`}
            >
              ${quickAmount}
            </button>
          ))}
        </div>
      </div>

      {/* Payout Info */}
      <div className="p-4 rounded-xl bg-success/10 border border-success/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-success" />
            <span className="text-muted-foreground">Potential Profit</span>
          </div>
          <div className="text-right">
            <p className="text-2xl font-mono font-bold text-success">
              +${profitAmount.toFixed(2)}
            </p>
            <p className="text-sm text-muted-foreground">
              ({tournament.fixed_payout_percentage}% payout)
            </p>
          </div>
        </div>
      </div>

      {/* Trading Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          onClick={() => handleTrade('put')}
          disabled={!selectedMarket}
          className="h-14 text-lg font-bold bg-destructive hover:bg-destructive/90"
        >
          <TrendingDown className="w-6 h-6 mr-2" />
          DOWN
        </Button>
        <Button
          onClick={() => handleTrade('call')}
          disabled={!selectedMarket}
          className="h-14 text-lg font-bold bg-success hover:bg-success/90"
        >
          <TrendingUp className="w-6 h-6 mr-2" />
          UP
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
        <div className="text-center">
          <p className="text-xs text-muted-foreground">Trades</p>
          <p className="font-bold text-foreground">{participant.total_trades}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-muted-foreground">Won</p>
          <p className="font-bold text-success">{participant.winning_trades}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-muted-foreground">Lost</p>
          <p className="font-bold text-destructive">{participant.losing_trades}</p>
        </div>
      </div>
    </div>
  );
};

export default TournamentTradingPanel;
