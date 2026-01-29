import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { forexMarkets, cryptoMarkets } from '@/data/mockData';

// Icon colors for different trading pairs
const getMarketIconStyle = (symbol: string): { bg: string; text: string } => {
  const base = symbol.split('/')[0].toUpperCase();
  
  const iconStyles: Record<string, { bg: string; text: string }> = {
    // Crypto pairs
    'BTC': { bg: 'bg-amber-500/20', text: 'text-amber-500' },
    'ETH': { bg: 'bg-purple-500/20', text: 'text-purple-500' },
    'BNB': { bg: 'bg-yellow-500/20', text: 'text-yellow-500' },
    'SOL': { bg: 'bg-gradient-to-br from-purple-500/20 to-cyan-500/20', text: 'text-purple-400' },
    'XRP': { bg: 'bg-slate-400/20', text: 'text-slate-400' },
    // Forex pairs
    'EUR': { bg: 'bg-blue-600/20', text: 'text-blue-500' },
    'GBP': { bg: 'bg-indigo-500/20', text: 'text-indigo-400' },
    'USD': { bg: 'bg-emerald-500/20', text: 'text-emerald-500' },
    'JPY': { bg: 'bg-red-400/20', text: 'text-red-400' },
    'AUD': { bg: 'bg-yellow-600/20', text: 'text-yellow-500' },
  };
  
  return iconStyles[base] || { bg: 'bg-primary/20', text: 'text-primary' };
};

const MarketsSection: React.FC = () => {
  return (
    <section className="py-24 relative bg-secondary/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Trade Popular <span className="text-gradient">Markets</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Access global Forex and Cryptocurrency markets with competitive profit rates.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Forex Markets */}
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">$</span>
              Forex Pairs
            </h3>
            <div className="space-y-3">
              {forexMarkets.slice(0, 4).map((market) => {
                const iconStyle = getMarketIconStyle(market.symbol);
                return (
                  <div 
                    key={market.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${iconStyle.bg}`}>
                        <span className={`text-sm font-bold ${iconStyle.text}`}>{market.symbol.split('/')[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{market.symbol}</p>
                        <p className="text-xs text-muted-foreground">{market.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium text-foreground">{market.currentPrice.toFixed(4)}</p>
                      <div className={`flex items-center gap-1 text-sm ${market.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {market.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span>{market.change24h >= 0 ? '+' : ''}{market.change24h.toFixed(2)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crypto Markets */}
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center text-warning">₿</span>
              Crypto Pairs
            </h3>
            <div className="space-y-3">
              {cryptoMarkets.slice(0, 4).map((market) => {
                const iconStyle = getMarketIconStyle(market.symbol);
                return (
                  <div 
                    key={market.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${iconStyle.bg}`}>
                        <span className={`text-sm font-bold ${iconStyle.text}`}>{market.symbol.split('/')[0].slice(0, 3)}</span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{market.symbol}</p>
                        <p className="text-xs text-muted-foreground">{market.name}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono font-medium text-foreground">
                        ${market.currentPrice >= 1000 ? market.currentPrice.toFixed(2) : market.currentPrice.toFixed(4)}
                      </p>
                      <div className={`flex items-center gap-1 text-sm ${market.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {market.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        <span>{market.change24h >= 0 ? '+' : ''}{market.change24h.toFixed(2)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MarketsSection;
