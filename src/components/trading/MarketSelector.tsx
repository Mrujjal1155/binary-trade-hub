import React, { useState } from 'react';
import { Search, TrendingUp, TrendingDown, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading } from '@/contexts/TradingContext';

const MarketSelector: React.FC = () => {
  const { markets, selectedMarket, setSelectedMarket } = useTrading();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'forex' | 'crypto'>('all');

  const filteredMarkets = markets.filter(market => {
    const matchesSearch = market.symbol.toLowerCase().includes(search.toLowerCase()) ||
                          market.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = activeTab === 'all' || market.type === activeTab;
    return matchesSearch && matchesType && market.isActive;
  });

  return (
    <div className="glass-card p-4 h-full">
      <h3 className="text-lg font-semibold mb-4 text-foreground">Markets</h3>
      
      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search markets..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-secondary/50 border-border/50"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {(['all', 'forex', 'crypto'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-secondary/50 text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Market List */}
      <div className="space-y-2 max-h-[400px] overflow-y-auto">
        {filteredMarkets.map((market) => (
          <button
            key={market.id}
            onClick={() => setSelectedMarket(market)}
            className={`w-full flex items-center justify-between p-3 rounded-lg transition-all duration-200 ${
              selectedMarket?.id === market.id 
                ? 'bg-primary/10 border border-primary/30' 
                : 'bg-secondary/30 hover:bg-secondary/50 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                market.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
              }`}>
                {market.symbol.split('/')[0].slice(0, 3)}
              </div>
              <div className="text-left">
                <p className="font-medium text-sm text-foreground">{market.symbol}</p>
                <p className="text-xs text-muted-foreground">{market.profitPercentage}% profit</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm text-foreground">
                {market.currentPrice >= 1000 ? market.currentPrice.toFixed(2) : market.currentPrice.toFixed(4)}
              </p>
              <div className={`flex items-center gap-1 text-xs ${
                market.change24h >= 0 ? 'text-success' : 'text-destructive'
              }`}>
                {market.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                <span>{market.change24h >= 0 ? '+' : ''}{market.change24h.toFixed(2)}%</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default MarketSelector;
