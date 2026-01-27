import React, { useState } from 'react';
import { Search, TrendingUp, TrendingDown, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading } from '@/contexts/TradingContext';
import { Market } from '@/types/trading';

interface MarketSelectorProps {
  onSelect?: () => void;
}

const MarketSelector: React.FC<MarketSelectorProps> = ({ onSelect }) => {
  const { markets, selectedMarket, setSelectedMarket } = useTrading();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'forex' | 'crypto'>('all');

  const filteredMarkets = markets.filter(market => {
    const matchesSearch = market.symbol.toLowerCase().includes(search.toLowerCase()) ||
                          market.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = activeTab === 'all' || market.type === activeTab;
    return matchesSearch && matchesType && market.isActive;
  });

  const handleSelect = (market: Market) => {
    setSelectedMarket(market);
    onSelect?.();
  };

  return (
    <div className="h-full flex flex-col">
      <h3 className="text-lg font-semibold mb-4 text-foreground hidden lg:block">Markets</h3>
      
      {/* Search */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search markets..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-secondary/50 border-border/50 h-11"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-3 p-1 bg-secondary/30 rounded-lg">
        {(['all', 'forex', 'crypto'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-all touch-target ${
              activeTab === tab 
                ? 'bg-primary text-primary-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab === 'all' ? 'All' : tab === 'forex' ? 'Forex' : 'Crypto'}
          </button>
        ))}
      </div>

      {/* Market List - Desktop */}
      <div className="hidden lg:block flex-1 overflow-y-auto space-y-2">
        {filteredMarkets.map((market) => (
          <MarketItem 
            key={market.id} 
            market={market} 
            isSelected={selectedMarket?.id === market.id}
            onSelect={() => handleSelect(market)}
            variant="compact"
          />
        ))}
      </div>

      {/* Market List - Mobile Cards */}
      <div className="lg:hidden flex-1 overflow-y-auto space-y-2">
        {filteredMarkets.map((market) => (
          <MarketItem 
            key={market.id} 
            market={market} 
            isSelected={selectedMarket?.id === market.id}
            onSelect={() => handleSelect(market)}
            variant="card"
          />
        ))}
      </div>
    </div>
  );
};

interface MarketItemProps {
  market: Market;
  isSelected: boolean;
  onSelect: () => void;
  variant: 'compact' | 'card';
}

const MarketItem: React.FC<MarketItemProps> = ({ market, isSelected, onSelect, variant }) => {
  if (variant === 'card') {
    return (
      <button
        onClick={onSelect}
        className={`w-full p-4 rounded-xl transition-all duration-200 active:scale-[0.98] ${
          isSelected 
            ? 'bg-primary/10 border-2 border-primary/50' 
            : 'bg-secondary/30 border-2 border-transparent active:bg-secondary/50'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold ${
              market.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
            }`}>
              {market.symbol.split('/')[0].slice(0, 3)}
            </div>
            <div className="text-left">
              <p className="font-semibold text-foreground">{market.symbol}</p>
              <p className="text-xs text-muted-foreground">{market.profitPercentage}% profit</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-mono font-medium text-foreground">
                {market.currentPrice >= 1000 ? market.currentPrice.toFixed(2) : market.currentPrice.toFixed(4)}
              </p>
              <div className={`flex items-center justify-end gap-1 text-xs ${
                market.change24h >= 0 ? 'text-success' : 'text-destructive'
              }`}>
                {market.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                <span>{market.change24h >= 0 ? '+' : ''}{market.change24h.toFixed(2)}%</span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      onClick={onSelect}
      className={`w-full flex items-center justify-between p-3 rounded-lg transition-all duration-200 ${
        isSelected 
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
  );
};

export default MarketSelector;
