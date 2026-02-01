import React from 'react';
import { useTournamentTrading } from '@/contexts/TournamentTradingContext';
import { TrendingUp, TrendingDown, Clock, Trophy } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

const TournamentTradeHistory: React.FC = () => {
  const { trades, getOpenTrades, getClosedTrades } = useTournamentTrading();
  
  const openTrades = getOpenTrades();
  const closedTrades = getClosedTrades();

  const formatPrice = (price: number) => {
    if (price >= 1000) return `$${price.toFixed(2)}`;
    if (price >= 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(6)}`;
  };

  return (
    <div className="glass-card">
      <div className="p-4 border-b border-border flex items-center gap-2">
        <Trophy className="w-5 h-5 text-primary" />
        <h3 className="font-semibold text-foreground">Tournament Trades</h3>
        <Badge variant="outline" className="ml-auto">
          {trades.length} trades
        </Badge>
      </div>

      {trades.length === 0 ? (
        <div className="p-8 text-center">
          <Trophy className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No trades yet</p>
          <p className="text-sm text-muted-foreground/70">Start trading to see your history</p>
        </div>
      ) : (
        <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
          {/* Open Trades */}
          {openTrades.map((trade) => (
            <div key={trade.id} className="p-4 bg-primary/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                  }`}>
                    {trade.direction === 'call' ? (
                      <TrendingUp className="w-5 h-5 text-success" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-destructive" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{trade.market_symbol}</span>
                      <Badge className="bg-primary/20 text-primary animate-pulse">
                        <Clock className="w-3 h-3 mr-1" />
                        Active
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Entry: {formatPrice(trade.entry_price)} • {trade.expiry_time}s
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-foreground">${trade.amount}</p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(trade.created_at), 'HH:mm:ss')}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {/* Closed Trades */}
          {closedTrades.map((trade) => (
            <div key={trade.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                  }`}>
                    {trade.direction === 'call' ? (
                      <TrendingUp className="w-5 h-5 text-success" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-destructive" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{trade.market_symbol}</span>
                      <Badge 
                        variant={trade.status === 'won' ? 'default' : 'destructive'}
                        className={trade.status === 'won' ? 'bg-success text-white' : ''}
                      >
                        {trade.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatPrice(trade.entry_price)} → {trade.exit_price ? formatPrice(trade.exit_price) : '-'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-mono font-bold ${
                    trade.status === 'won' ? 'text-success' : 'text-destructive'
                  }`}>
                    {trade.status === 'won' ? '+' : '-'}${trade.profit ? Math.abs(trade.profit).toFixed(2) : trade.amount}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(trade.created_at), 'HH:mm:ss')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TournamentTradeHistory;
