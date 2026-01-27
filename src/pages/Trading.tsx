import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import DashboardSidebar from '@/components/dashboard/DashboardSidebar';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import CandlestickChart from '@/components/trading/CandlestickChart';
import MarketSelector from '@/components/trading/MarketSelector';
import TradingPanel from '@/components/trading/TradingPanel';
import TradeHistory from '@/components/trading/TradeHistory';
import MobileBottomNav from '@/components/mobile/MobileBottomNav';
import MobileTradingButtons from '@/components/mobile/MobileTradingButtons';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

const Trading: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const { selectedMarket } = useTrading();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [tradeAmount, setTradeAmount] = useState('100');
  const [showMarkets, setShowMarkets] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (isAdmin) {
    return <Navigate to="/admin" />;
  }

  return (
    <div className="min-h-screen bg-background pb-[200px] lg:pb-0">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <DashboardSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>
      
      <div className={`transition-all duration-300 lg:${sidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* Desktop Header */}
        <div className="hidden lg:block">
          <DashboardHeader onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        </div>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-card/95 backdrop-blur-xl border-b border-border/50">
          <div className="flex items-center justify-between px-4 py-3">
            {/* Market Selector Button */}
            <Sheet open={showMarkets} onOpenChange={setShowMarkets}>
              <SheetTrigger asChild>
                <button className="flex items-center gap-2 touch-target">
                  {selectedMarket && (
                    <>
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        selectedMarket.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
                      }`}>
                        <span className="font-bold text-xs">{selectedMarket.symbol.split('/')[0].slice(0, 3)}</span>
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-sm text-foreground">{selectedMarket.symbol}</p>
                        <p className="text-[10px] text-muted-foreground">{selectedMarket.profit_percentage}% profit</p>
                      </div>
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    </>
                  )}
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="h-[80vh] rounded-t-3xl">
                <SheetHeader className="pb-4">
                  <SheetTitle>Select Market</SheetTitle>
                </SheetHeader>
                <MarketSelector onSelect={() => setShowMarkets(false)} />
              </SheetContent>
            </Sheet>

            {/* Price Display */}
            {selectedMarket && (
              <div className="text-right">
                <p className="text-lg font-mono font-bold text-foreground">
                  {selectedMarket.current_price >= 1000 
                    ? `$${selectedMarket.current_price.toFixed(2)}` 
                    : selectedMarket.current_price.toFixed(5)}
                </p>
                <p className={`text-xs ${selectedMarket.change_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {selectedMarket.change_24h >= 0 ? '+' : ''}{selectedMarket.change_24h.toFixed(2)}%
                </p>
              </div>
            )}
          </div>
        </header>
        
        <main className="p-2 lg:p-6">
          {/* Mobile Layout */}
          <div className="lg:hidden space-y-3">
            {/* Chart */}
            <div className="glass-card p-2 rounded-xl">
              <div className="h-[220px] sm:h-[280px]">
                {selectedMarket && <CandlestickChart currentPrice={selectedMarket.current_price} />}
              </div>
            </div>

            {/* Trading Settings - Collapsible */}
            <div className="glass-card rounded-xl overflow-hidden">
              <button 
                onClick={() => setShowSettings(!showSettings)}
                className="w-full flex items-center justify-between p-4 touch-target"
              >
                <span className="font-semibold text-foreground">Trade Settings</span>
                {showSettings ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
              </button>
              <div className={`transition-all duration-300 overflow-hidden ${showSettings ? 'max-h-[600px]' : 'max-h-0'}`}>
                <div className="px-4 pb-4">
                  <TradingPanel onAmountChange={setTradeAmount} />
                </div>
              </div>
            </div>

            {/* Trade History */}
            <TradeHistory />
          </div>

          {/* Desktop Layout */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-4">
            {/* Market Selector */}
            <div className="lg:col-span-3 xl:col-span-2">
              <div className="glass-card p-4 h-full">
                <MarketSelector />
              </div>
            </div>

            {/* Chart */}
            <div className="lg:col-span-6 xl:col-span-7">
              <div className="glass-card p-4 mb-4">
                {/* Chart Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {selectedMarket && (
                      <>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          selectedMarket.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
                        }`}>
                          <span className="font-bold text-sm">{selectedMarket.symbol.split('/')[0].slice(0, 3)}</span>
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-foreground">{selectedMarket.symbol}</h2>
                          <p className="text-sm text-muted-foreground">{selectedMarket.name}</p>
                        </div>
                      </>
                    )}
                  </div>
                  {selectedMarket && (
                    <div className="text-right">
                      <p className="text-2xl font-mono font-bold text-foreground">
                        {selectedMarket.current_price >= 1000 
                          ? `$${selectedMarket.current_price.toFixed(2)}` 
                          : selectedMarket.current_price.toFixed(5)}
                      </p>
                      <p className={`text-sm ${selectedMarket.change_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {selectedMarket.change_24h >= 0 ? '+' : ''}{selectedMarket.change_24h.toFixed(2)}%
                      </p>
                    </div>
                  )}
                </div>

                {/* Chart */}
                <div className="h-[400px]">
                  {selectedMarket && <CandlestickChart currentPrice={selectedMarket.current_price} />}
                </div>
              </div>

              {/* Trade History */}
              <TradeHistory />
            </div>

            {/* Trading Panel */}
            <div className="lg:col-span-3">
              <TradingPanel />
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Sticky Trading Buttons */}
      <MobileTradingButtons amount={tradeAmount} />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};

export default Trading;
