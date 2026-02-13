import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ChevronDown, Star, Search, TrendingUp, TrendingDown, ChevronRight } from 'lucide-react';
import { useTournamentTrading, TournamentMarket } from '@/contexts/TournamentTradingContext';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import CurrencyIcon from '@/components/CurrencyIcon';

const FAVORITES_KEY = 'market_favorites';

const getFavorites = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
  } catch {
    return [];
  }
};

const TournamentAssetSelector: React.FC = () => {
  const { selectedMarket, markets, setSelectedMarket, tournament } = useTournamentTrading();
  const [showMarkets, setShowMarkets] = useState(false);
  const [favIds, setFavIds] = useState(getFavorites);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'favorites' | 'all' | 'forex' | 'crypto'>('all');

  useEffect(() => {
    if (!showMarkets) {
      setFavIds(getFavorites());
    }
  }, [showMarkets]);

  const toggleFavorite = useCallback((marketId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavIds(prev => {
      const next = prev.includes(marketId)
        ? prev.filter(id => id !== marketId)
        : [...prev, marketId];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const favoriteMarkets = useMemo(() => {
    return markets.filter(m => favIds.includes(m.id) && m.is_active);
  }, [markets, favIds]);

  const getEffectiveType = useCallback((market: TournamentMarket): 'forex' | 'crypto' => {
    if (market.type !== 'otc') return market.type as 'forex' | 'crypto';
    const base = market.symbol.replace('OTC-', '').split('/')[0].toUpperCase();
    const cryptoSymbols = ['BTC','ETH','BNB','SOL','XRP','ADA','DOGE','DOT','MATIC','LTC','LINK','AVAX','ATOM','UNI','SHIB','TRX','NEAR','FTM','ALGO','APE'];
    return cryptoSymbols.includes(base) ? 'crypto' : 'forex';
  }, []);

  const filteredMarkets = useMemo(() => {
    return markets.filter(market => {
      const matchesSearch = market.symbol.toLowerCase().includes(search.toLowerCase()) ||
                            market.name.toLowerCase().includes(search.toLowerCase());
      const matchesType = activeTab === 'all' || activeTab === 'favorites'
        ? true
        : getEffectiveType(market) === activeTab;
      const matchesFav = activeTab === 'favorites' ? favIds.includes(market.id) : true;
      return matchesSearch && matchesType && market.is_active && matchesFav;
    });
  }, [markets, search, activeTab, favIds, getEffectiveType]);

  const favCount = useMemo(() => markets.filter(m => favIds.includes(m.id) && m.is_active).length, [markets, favIds]);

  if (!selectedMarket) return null;

  const isOTC = selectedMarket.type === 'otc';

  const handleQuickSelect = (market: TournamentMarket) => {
    setSelectedMarket(market);
  };

  const handleSelect = (market: TournamentMarket) => {
    setSelectedMarket(market);
    setShowMarkets(false);
    setSearch('');
  };

  return (
    <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col items-start gap-2">
      {/* Favorite quick-access strip */}
      {favoriteMarkets.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto max-w-full pb-1 scrollbar-none">
          {favoriteMarkets.map((market) => (
            <button
              key={market.id}
              onClick={() => handleQuickSelect(market)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg backdrop-blur-sm border shadow-md transition-all active:scale-95 flex-shrink-0 ${
                selectedMarket.id === market.id
                  ? 'bg-primary/20 border-primary/50'
                  : 'bg-card/80 border-border/50'
              }`}
            >
              <CurrencyIcon symbol={market.symbol} size="xs" />
              <span className="text-xs font-semibold text-foreground whitespace-nowrap">{market.symbol}</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
              </span>
              <span className={`text-[10px] font-bold ${market.change_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                {market.change_24h >= 0 ? '+' : ''}{market.change_24h.toFixed(2)}%
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Asset Selector */}
      <Sheet open={showMarkets} onOpenChange={setShowMarkets}>
        <SheetTrigger asChild>
          <button className="flex items-center gap-2 px-3 py-2 rounded-xl bg-card/90 backdrop-blur-sm border border-border/50 shadow-lg">
            <div className="flex items-center gap-2">
              <CurrencyIcon symbol={selectedMarket.symbol} size="sm" />
              <div className="flex flex-col items-start">
                <span className="font-semibold text-sm text-foreground">{selectedMarket.symbol}</span>
                {isOTC && (
                  <span className="text-[10px] text-purple-400 font-medium">OTC 24/7</span>
                )}
              </div>
            </div>
            <div className="px-2 py-0.5 rounded-full bg-success/20 text-success text-xs font-bold">
              {tournament?.fixed_payout_percentage}%
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[80vh] rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle>Select Asset</SheetTitle>
          </SheetHeader>

          <div className="h-full flex flex-col">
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
            <div className="flex gap-1 mb-3 p-1 bg-secondary/30 rounded-lg overflow-x-auto">
              {([
                { key: 'favorites' as const, label: <span className="flex items-center gap-1 justify-center"><Star className="w-3 h-3" />{favCount > 0 && <span className="text-[10px]">({favCount})</span>}</span> },
                { key: 'all' as const, label: 'All' },
                { key: 'forex' as const, label: 'Forex' },
                { key: 'crypto' as const, label: 'Crypto' },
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

            {/* Empty favorites */}
            {activeTab === 'favorites' && filteredMarkets.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                <Star className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground font-medium">No favorites yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Tap the ★ icon on any asset to add it here</p>
              </div>
            )}

            {/* Market List - Mobile Cards */}
            <div className="lg:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pb-4">
              {filteredMarkets.map((market) => (
                <TournamentMarketItem
                  key={market.id}
                  market={market}
                  isSelected={selectedMarket.id === market.id}
                  isFavorite={favIds.includes(market.id)}
                  onSelect={() => handleSelect(market)}
                  onToggleFavorite={toggleFavorite}
                  variant="card"
                />
              ))}
            </div>

            {/* Market List - Desktop */}
            <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto space-y-2">
              {filteredMarkets.map((market) => (
                <TournamentMarketItem
                  key={market.id}
                  market={market}
                  isSelected={selectedMarket.id === market.id}
                  isFavorite={favIds.includes(market.id)}
                  onSelect={() => handleSelect(market)}
                  onToggleFavorite={toggleFavorite}
                  variant="compact"
                />
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

interface TournamentMarketItemProps {
  market: TournamentMarket;
  isSelected: boolean;
  isFavorite: boolean;
  onSelect: () => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  variant: 'compact' | 'card';
}

const TournamentMarketItem: React.FC<TournamentMarketItemProps> = ({ market, isSelected, isFavorite, onSelect, onToggleFavorite, variant }) => {
  const isOTC = market.type === 'otc';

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
      <div className="flex items-center gap-2">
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

export default TournamentAssetSelector;
