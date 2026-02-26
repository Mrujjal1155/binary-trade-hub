import React, { useState, useCallback, useMemo } from 'react';
import { Search, TrendingUp, TrendingDown, ChevronRight, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useTrading, Market } from '@/contexts/TradingContext';
import CurrencyIcon from '@/components/CurrencyIcon';

interface MarketSelectorProps {
  onSelect?: () => void;
}

const FAVORITES_KEY = 'market_favorites';

const getFavorites = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
  } catch {
    return [];
  }
};

const MarketSelector: React.FC<MarketSelectorProps> = ({ onSelect }) => {
  const { markets, selectedMarket, setSelectedMarket } = useTrading();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'favorites' | 'all' | 'forex' | 'crypto' | 'commodities' | 'stocks'>('all');
  const [favorites, setFavorites] = useState<string[]>(getFavorites);

  const toggleFavorite = useCallback((marketId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => {
      const next = prev.includes(marketId)
        ? prev.filter(id => id !== marketId)
        : [...prev, marketId];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Determine OTC base type from symbol (OTC-BTC/USD → crypto, OTC-EUR/USD → forex)
  const getEffectiveType = useCallback((market: Market): 'forex' | 'crypto' | 'commodities' | 'stocks' => {
    const rawSymbol = market.symbol.replace('OTC-', '').replace('-OTC', '');
    const symbol = rawSymbol.split('/')[0].toUpperCase();
    // Also check if the symbol (without pair separator) starts with a known crypto prefix
    const upperSymbol = rawSymbol.replace('/', '').replace('_', '').toUpperCase();
    const cryptoSymbols = ['BTC','ETH','BNB','SOL','XRP','ADA','DOGE','DOT','MATIC','LTC','LINK','AVAX','ATOM','UNI','SHIB','TRX','NEAR','FTM','ALGO','APE','BTAC'];
    const commoditySymbols = ['GOLD','SILVER','XAU','XAG','OIL','BRENT','CRUDE','PLATINUM','PALLADIUM','COPPER','NATURAL','GAS','WHEAT','CORN','SOYBEAN','COFFEE','SUGAR','COTTON','COCOA','LUMBER','IRON'];
    const stockSymbols = ['MICROSOFT','MSFT','APPLE','AAPL','GOOGLE','GOOGL','AMAZON','AMZN','TESLA','TSLA','META','NVIDIA','NVDA','NETFLIX','NFLX','AMD','INTEL','INTC','DISNEY','DIS','SPOTIFY','SPOT','UBER','SNAP','TWITTER','PYPL','SQ','COIN','PLTR','CRM','BA'];
    if (cryptoSymbols.includes(symbol)) return 'crypto';
    // For symbols like BTACUSDT, check if it starts with a known crypto
    if (cryptoSymbols.some(cs => upperSymbol.startsWith(cs))) return 'crypto';
    if (commoditySymbols.includes(symbol)) return 'commodities';
    if (stockSymbols.includes(symbol)) return 'stocks';
    // Default: if market.type is forex/crypto use that, otherwise forex
    if (market.type === 'crypto') return 'crypto';
    return 'forex';
  }, []);

  const filteredMarkets = useMemo(() => {
    return markets.filter(market => {
      const matchesSearch = market.symbol.toLowerCase().includes(search.toLowerCase()) ||
                            market.name.toLowerCase().includes(search.toLowerCase());
      const matchesType = activeTab === 'all' || activeTab === 'favorites'
        ? true
        : getEffectiveType(market) === activeTab;
      const matchesFav = activeTab === 'favorites' ? favorites.includes(market.id) : true;
      return matchesSearch && matchesType && matchesFav;
    }).sort((a, b) => {
      // Active markets first, closed markets last
      if (a.is_active && !b.is_active) return -1;
      if (!a.is_active && b.is_active) return 1;
      return 0;
    });
  }, [markets, search, activeTab, favorites, getEffectiveType]);

  const handleSelect = (market: Market) => {
    setSelectedMarket(market);
    onSelect?.();
  };

  const favCount = useMemo(() => markets.filter(m => favorites.includes(m.id) && m.is_active).length, [markets, favorites]);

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
      <div className="flex gap-1 mb-3 p-1 bg-secondary/30 rounded-lg overflow-x-auto scrollbar-none">
        {([
          { key: 'favorites' as const, label: <span className="flex items-center gap-1 justify-center"><Star className="w-3 h-3" />{favCount > 0 && <span className="text-[10px]">({favCount})</span>}</span> },
          { key: 'all' as const, label: 'All' },
          { key: 'crypto' as const, label: 'Crypto' },
          { key: 'forex' as const, label: 'Forex' },
          { key: 'commodities' as const, label: 'Commodities' },
          { key: 'stocks' as const, label: 'Stocks' },
        ]).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 px-2 py-2 rounded-md text-xs font-medium transition-all touch-target whitespace-nowrap ${
              activeTab === tab.key 
                ? tab.key === 'favorites' ? 'bg-amber-500 text-white shadow-sm' : 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Empty favorites state */}
      {activeTab === 'favorites' && filteredMarkets.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
          <Star className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground font-medium">No favorites yet</p>
          <p className="text-xs text-muted-foreground/70 mt-1">Tap the ★ icon on any asset to add it here</p>
        </div>
      )}

      {/* Market List - Desktop */}
      <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto space-y-2">
        {filteredMarkets.map((market) => (
          <MarketItem 
            key={market.id} 
            market={market} 
            isSelected={selectedMarket?.id === market.id}
            isFavorite={favorites.includes(market.id)}
            onSelect={() => handleSelect(market)}
            onToggleFavorite={toggleFavorite}
            variant="compact"
          />
        ))}
      </div>

      {/* Market List - Mobile Cards */}
      <div className="lg:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pb-4">
        {filteredMarkets.map((market) => (
          <MarketItem 
            key={market.id} 
            market={market} 
            isSelected={selectedMarket?.id === market.id}
            isFavorite={favorites.includes(market.id)}
            onSelect={() => handleSelect(market)}
            onToggleFavorite={toggleFavorite}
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
  isFavorite: boolean;
  onSelect: () => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  variant: 'compact' | 'card';
}

const MarketItem: React.FC<MarketItemProps> = ({ market, isSelected, isFavorite, onSelect, onToggleFavorite, variant }) => {
  const isOTC = market.type === 'otc';
  const isClosed = !market.is_active;
  
  if (variant === 'card') {
    return (
      <button
        onClick={onSelect}
        className={`w-full p-4 rounded-xl transition-all duration-200 active:scale-[0.98] ${
          isClosed ? 'opacity-50' :
          isSelected 
            ? 'bg-primary/10 border-2 border-primary/50' 
            : 'bg-secondary/30 border-2 border-transparent active:bg-secondary/50'
        } ${!isClosed && !isSelected ? 'border-2 border-transparent' : ''}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Favorite star */}
            <button
              onClick={(e) => onToggleFavorite(market.id, e)}
              className="p-1 -ml-1 rounded-full active:scale-90 transition-transform"
            >
              <Star className={`w-4 h-4 transition-colors ${
                isFavorite ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'
              }`} />
            </button>
            <CurrencyIcon symbol={market.symbol} size="lg" />
            <div className="text-left">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground">{market.symbol}</p>
                {isOTC && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-400">
                    24/7
                  </span>
                )}
                {isClosed && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-destructive/20 text-destructive">
                    Closed
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{market.profit_percentage}% profit</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-mono font-medium text-foreground">
                {market.current_price < 1 ? market.current_price.toFixed(5) : market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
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
        isClosed ? 'opacity-50' :
        isSelected 
          ? 'bg-primary/10 border border-primary/30' 
          : 'bg-secondary/30 hover:bg-secondary/50 border border-transparent'
      } ${!isClosed && !isSelected ? 'border border-transparent' : ''}`}
    >
      <div className="flex items-center gap-2">
        {/* Favorite star */}
        <button
          onClick={(e) => onToggleFavorite(market.id, e)}
          className="p-1 rounded-full active:scale-90 transition-transform"
        >
          <Star className={`w-3.5 h-3.5 transition-colors ${
            isFavorite ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'
          }`} />
        </button>
        <CurrencyIcon symbol={market.symbol} size="sm" />
        <div className="text-left">
          <div className="flex items-center gap-1">
            <p className="font-medium text-sm text-foreground">{market.symbol}</p>
            {isOTC && (
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
            )}
            {isClosed && (
              <span className="text-[10px] font-bold text-destructive">Closed</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{market.profit_percentage}%</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-mono text-sm text-foreground">
          {market.current_price < 1 ? market.current_price.toFixed(5) : market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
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
