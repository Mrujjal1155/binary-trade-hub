import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import MarketSelector from './MarketSelector';
import CurrencyIcon from '@/components/CurrencyIcon';

const TradingAssetSelector: React.FC = () => {
  const { selectedMarket } = useTrading();
  const [showMarkets, setShowMarkets] = useState(false);

  if (!selectedMarket) return null;

  const isOTC = selectedMarket.type === 'otc';

  return (
    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between z-20">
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
