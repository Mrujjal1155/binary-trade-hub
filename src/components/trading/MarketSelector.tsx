import React, { useState } from 'react';
import { Search, TrendingUp, TrendingDown, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading, Market } from '@/contexts/TradingContext';

// Icon colors for different trading pairs
const getMarketIconStyle = (symbol: string): { bg: string; text: string } => {
  // Check for OTC symbols
  if (symbol.startsWith('OTC-')) {
    return { bg: 'bg-purple-500/20', text: 'text-purple-400' };
  }
  
  const base = symbol.split('/')[0].toUpperCase();
  
  const iconStyles: Record<string, { bg: string; text: string }> = {
    // Crypto pairs
    'BTC': { bg: 'bg-amber-500/20', text: 'text-amber-500' },
    'ETH': { bg: 'bg-purple-500/20', text: 'text-purple-500' },
    'BNB': { bg: 'bg-yellow-500/20', text: 'text-yellow-500' },
    'SOL': { bg: 'bg-gradient-to-br from-purple-500/20 to-cyan-500/20', text: 'text-purple-400' },
    'XRP': { bg: 'bg-slate-400/20', text: 'text-slate-400' },
    'ADA': { bg: 'bg-blue-500/20', text: 'text-blue-500' },
    'DOGE': { bg: 'bg-yellow-400/20', text: 'text-yellow-400' },
    'DOT': { bg: 'bg-pink-500/20', text: 'text-pink-500' },
    'MATIC': { bg: 'bg-purple-600/20', text: 'text-purple-600' },
    'LTC': { bg: 'bg-gray-400/20', text: 'text-gray-400' },
    'LINK': { bg: 'bg-blue-400/20', text: 'text-blue-400' },
    'AVAX': { bg: 'bg-red-500/20', text: 'text-red-500' },
    // Forex pairs
    'EUR': { bg: 'bg-blue-600/20', text: 'text-blue-500' },
    'GBP': { bg: 'bg-indigo-500/20', text: 'text-indigo-400' },
    'USD': { bg: 'bg-emerald-500/20', text: 'text-emerald-500' },
    'JPY': { bg: 'bg-red-400/20', text: 'text-red-400' },
    'AUD': { bg: 'bg-yellow-600/20', text: 'text-yellow-500' },
    'CAD': { bg: 'bg-red-500/20', text: 'text-red-500' },
    'CHF': { bg: 'bg-red-600/20', text: 'text-red-500' },
    'NZD': { bg: 'bg-cyan-500/20', text: 'text-cyan-500' },
  };
  
  return iconStyles[base] || { bg: 'bg-primary/20', text: 'text-primary' };
};

interface MarketSelectorProps {
  onSelect?: () => void;
}

const MarketSelector: React.FC<MarketSelectorProps> = ({ onSelect }) => {
  const { markets, selectedMarket, setSelectedMarket } = useTrading();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'forex' | 'crypto' | 'otc'>('all');

  const filteredMarkets = markets.filter(market => {
    const matchesSearch = market.symbol.toLowerCase().includes(search.toLowerCase()) ||
                          market.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = activeTab === 'all' || market.type === activeTab;
    return matchesSearch && matchesType && market.is_active;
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
        {(['all', 'forex', 'crypto', 'otc'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-2 py-2 rounded-md text-xs font-medium transition-all touch-target ${
              activeTab === tab 
                ? 'bg-primary text-primary-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab === 'all' ? 'All' : tab === 'forex' ? 'Forex' : tab === 'crypto' ? 'Crypto' : 
              <span className="flex items-center gap-1 justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                OTC
              </span>
            }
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
  const iconStyle = getMarketIconStyle(market.symbol);
  const isOTC = market.type === 'otc';
  const baseSymbol = isOTC 
    ? market.symbol.replace('OTC-', '').split('/')[0]
    : market.symbol.split('/')[0];
  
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
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold ${iconStyle.bg} ${iconStyle.text}`}>
              {baseSymbol.slice(0, 3)}
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground">{market.symbol}</p>
                {isOTC && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-400">
                    24/7
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{market.profit_percentage}% profit</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-mono font-medium text-foreground">
                {market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
              </p>
              <div className={`flex items-center justify-end gap-1 text-xs ${
                market.change_24h >= 0 ? 'text-success' : 'text-destructive'
              }`}>
                {market.change_24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                <span>{market.change_24h >= 0 ? '+' : ''}{market.change_24h.toFixed(2)}%</span>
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
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${iconStyle.bg} ${iconStyle.text}`}>
          {baseSymbol.slice(0, 3)}
        </div>
        <div className="text-left">
          <div className="flex items-center gap-1">
            <p className="font-medium text-sm text-foreground">{market.symbol}</p>
            {isOTC && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            )}
          </div>
          <p className="text-xs text-muted-foreground">{market.profit_percentage}%</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-mono text-sm text-foreground">
          {market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
        </p>
        <div className={`flex items-center gap-1 text-xs ${
          market.change_24h >= 0 ? 'text-success' : 'text-destructive'
        }`}>
          {market.change_24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          <span>{market.change_24h >= 0 ? '+' : ''}{market.change_24h.toFixed(2)}%</span>
        </div>
      </div>
    </button>
  );
};

export default MarketSelector;
