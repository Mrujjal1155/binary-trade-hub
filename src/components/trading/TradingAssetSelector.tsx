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
import TradeHistoryPopup from './TradeHistoryPopup';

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

const TradingAssetSelector: React.FC = () => {
  const { selectedMarket } = useTrading();
  const [showMarkets, setShowMarkets] = useState(false);

  if (!selectedMarket) return null;

  const iconStyle = getMarketIconStyle(selectedMarket.symbol);
  const baseSymbol = selectedMarket.symbol.startsWith('OTC-') 
    ? selectedMarket.symbol.replace('OTC-', '').split('/')[0]
    : selectedMarket.symbol.split('/')[0];
  const isOTC = selectedMarket.type === 'otc';

  return (
    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between z-20">
      {/* Asset Selector */}
      <Sheet open={showMarkets} onOpenChange={setShowMarkets}>
        <SheetTrigger asChild>
          <button className="flex items-center gap-2 px-3 py-2 rounded-xl bg-card/90 backdrop-blur-sm border border-border/50 shadow-lg">
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${iconStyle.bg} ${iconStyle.text}`}>
                {baseSymbol.slice(0, 3)}
              </div>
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

      {/* Trade History Popup */}
      <TradeHistoryPopup />
    </div>
  );
};

export default TradingAssetSelector;
