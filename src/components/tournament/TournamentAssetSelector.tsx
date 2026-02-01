import React, { useState } from 'react';
import { useTournamentTrading } from '@/contexts/TournamentTradingContext';
import { ChevronDown, TrendingUp, TrendingDown, Percent, Search, X } from 'lucide-react';

const TournamentAssetSelector: React.FC = () => {
  const { markets, selectedMarket, setSelectedMarket, tournament } = useTournamentTrading();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMarkets = markets.filter(m => 
    m.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!selectedMarket) return null;

  const formatPrice = (price: number) => {
    if (price >= 1000) return `$${price.toFixed(2)}`;
    if (price >= 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(6)}`;
  };

  return (
    <>
      {/* Floating Selector Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="absolute top-3 left-3 z-20 flex items-center gap-2 px-3 py-2 rounded-xl bg-card/90 backdrop-blur-sm border border-border/50 shadow-lg"
      >
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
            selectedMarket.type === 'crypto' ? 'bg-warning/20 text-warning' : 
            selectedMarket.type === 'otc' ? 'bg-primary/20 text-primary' : 
            'bg-success/20 text-success'
          }`}>
            {selectedMarket.symbol.split('/')[0].slice(0, 2)}
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">{selectedMarket.symbol}</p>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">{tournament?.fixed_payout_percentage}%</span>
              <Percent className="w-2.5 h-2.5 text-success" />
            </div>
          </div>
        </div>
        <ChevronDown className="w-4 h-4 text-muted-foreground" />
      </button>

      {/* Full Screen Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-background">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">Select Asset</h2>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-lg hover:bg-secondary"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Asset List */}
          <div className="flex-1 overflow-y-auto p-2">
            {filteredMarkets.map((market) => (
              <button
                key={market.id}
                onClick={() => {
                  setSelectedMarket(market);
                  setIsOpen(false);
                  setSearchQuery('');
                }}
                className={`w-full flex items-center justify-between p-4 rounded-xl mb-2 transition-colors ${
                  selectedMarket.id === market.id 
                    ? 'bg-primary/20 border border-primary/30' 
                    : 'hover:bg-secondary border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                    market.type === 'crypto' ? 'bg-warning/20 text-warning' : 
                    market.type === 'otc' ? 'bg-primary/20 text-primary' : 
                    'bg-success/20 text-success'
                  }`}>
                    {market.symbol.split('/')[0].slice(0, 3)}
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-foreground">{market.symbol}</p>
                    <p className="text-sm text-muted-foreground">{market.name}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-mono font-semibold text-foreground">
                    {formatPrice(market.current_price)}
                  </p>
                  <div className={`flex items-center justify-end gap-1 text-sm ${
                    market.change_24h >= 0 ? 'text-success' : 'text-destructive'
                  }`}>
                    {market.change_24h >= 0 ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {market.change_24h >= 0 ? '+' : ''}{market.change_24h.toFixed(2)}%
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default TournamentAssetSelector;
