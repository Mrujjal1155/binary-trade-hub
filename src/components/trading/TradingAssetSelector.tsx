import React, { useState } from 'react';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useTrading } from '@/contexts/TradingContext';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import MarketSelector from './MarketSelector';

interface TradingAssetSelectorProps {
  showPendingTrades: boolean;
  onTogglePendingTrades: () => void;
}

const TradingAssetSelector: React.FC<TradingAssetSelectorProps> = ({
  showPendingTrades,
  onTogglePendingTrades,
}) => {
  const { selectedMarket, getOpenTrades } = useTrading();
  const [showMarkets, setShowMarkets] = useState(false);
  const openTradesCount = getOpenTrades().length;

  // Get flag emoji based on currency
  const getFlagEmoji = (symbol: string): string => {
    const base = symbol.split('/')[0].toUpperCase();
    const flags: Record<string, string> = {
      'USD': '🇺🇸',
      'EUR': '🇪🇺',
      'GBP': '🇬🇧',
      'JPY': '🇯🇵',
      'AUD': '🇦🇺',
      'CAD': '🇨🇦',
      'CHF': '🇨🇭',
      'NZD': '🇳🇿',
      'BTC': '₿',
      'ETH': 'Ξ',
      'XRP': '✕',
      'SOL': '◎',
      'BNB': '⬡',
    };
    return flags[base] || '📊';
  };

  if (!selectedMarket) return null;

  return (
    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between z-20">
      {/* Asset Selector */}
      <Sheet open={showMarkets} onOpenChange={setShowMarkets}>
        <SheetTrigger asChild>
          <button className="flex items-center gap-2 px-3 py-2 rounded-xl bg-card/90 backdrop-blur-sm border border-border/50 shadow-lg">
            <div className="flex items-center gap-1">
              <span className="text-lg">{getFlagEmoji(selectedMarket.symbol)}</span>
              <span className="font-semibold text-sm text-foreground">{selectedMarket.symbol}</span>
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

      {/* Pending Trades Toggle */}
      <button
        onClick={onTogglePendingTrades}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border shadow-lg transition-colors ${
          showPendingTrades 
            ? 'bg-primary/20 border-primary/50 text-primary' 
            : 'bg-card/90 backdrop-blur-sm border-border/50 text-muted-foreground'
        }`}
      >
        {showPendingTrades ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        <span className="text-xs font-medium">Trades</span>
        {openTradesCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-warning text-warning-foreground text-[10px] font-bold">
            {openTradesCount}
          </span>
        )}
      </button>
    </div>
  );
};

export default TradingAssetSelector;
