import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import { useTrading, Market } from '@/contexts/TradingContext';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import MarketSelector from './MarketSelector';
import CurrencyIcon from '@/components/CurrencyIcon';

const FAVORITES_KEY = 'market_favorites';

const getFavorites = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
  } catch {
    return [];
  }
};

const TradingAssetSelector: React.FC = () => {
  const { selectedMarket, markets, setSelectedMarket } = useTrading();
  const [showMarkets, setShowMarkets] = useState(false);
  const [favIds, setFavIds] = useState(getFavorites);

  // Re-sync favorites when sheet closes (user may have toggled stars)
  useEffect(() => {
    if (!showMarkets) {
      setFavIds(getFavorites());
    }
  }, [showMarkets]);

  const favoriteMarkets = useMemo(() => {
    return markets.filter(m => favIds.includes(m.id) && m.is_active);
  }, [markets, favIds]);

  if (!selectedMarket) return null;

  const isOTC = selectedMarket.type === 'otc';

  const handleQuickSelect = (market: Market) => {
    setSelectedMarket(market);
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
                {market.current_price < 1 ? market.current_price.toFixed(5) : market.current_price >= 1000 ? market.current_price.toFixed(2) : market.current_price.toFixed(4)}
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
              {selectedMarket.profit_percentage}%
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[80vh] rounded-t-3xl">
          <SheetHeader className="pb-4">
            <SheetTitle>Select Asset</SheetTitle>
          </SheetHeader>
          <MarketSelector onSelect={() => setShowMarkets(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default TradingAssetSelector;
