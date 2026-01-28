import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
import CandlestickChart from '@/components/trading/CandlestickChart';
import MarketSelector from '@/components/trading/MarketSelector';
import TradingPanel from '@/components/trading/TradingPanel';
import TradeHistory from '@/components/trading/TradeHistory';
import TradingTopBar from '@/components/trading/TradingTopBar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import TradingAssetSelector from '@/components/trading/TradingAssetSelector';
import MobileTradingControls from '@/components/trading/MobileTradingControls';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

const Trading: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const { selectedMarket } = useTrading();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [tradeAmount, setTradeAmount] = useState('100');
  const [showPendingTrades, setShowPendingTrades] = useState(true);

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
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar - Hidden on Mobile */}
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="lg:hidden flex flex-col h-[100dvh]">
        {/* Top Bar - Fixed Height */}
        <div className="flex-shrink-0">
          <TradingTopBar />
        </div>

        {/* Chart Section - Takes 55% of remaining space */}
        <div className="flex-1 min-h-0 max-h-[55vh] relative overflow-hidden">
          {selectedMarket && (
            <CandlestickChart 
              currentPrice={selectedMarket.current_price} 
              symbol={selectedMarket.symbol}
            />
          )}
          
          {/* Floating Asset Selector */}
          <TradingAssetSelector 
            showPendingTrades={showPendingTrades}
            onTogglePendingTrades={() => setShowPendingTrades(!showPendingTrades)}
          />
        </div>

        {/* Trade Controls - Fixed at bottom, above navigation */}
        <div className="flex-shrink-0">
          <MobileTradingControls 
            amount={tradeAmount}
            onAmountChange={setTradeAmount}
          />
        </div>

        {/* Bottom Navigation - Safe area padding */}
        <div className="flex-shrink-0 pb-safe">
          <TradingBottomNav />
        </div>
      </div>

      {/* ==================== DESKTOP LAYOUT ==================== */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-4 xl:p-6 min-h-screen">
          <div className="flex gap-4 xl:gap-6">
            {/* Left Side: Market Selector + Chart (70%) */}
            <div className="flex-1 min-w-0">
              <div className="flex gap-4 xl:gap-6">
                {/* Market Selector - Narrow Column */}
                <div className="w-48 xl:w-56 flex-shrink-0">
                  <div className="glass-card p-4 sticky top-4">
                    <MarketSelector />
                  </div>
                </div>

                {/* Chart Area */}
                <div className="flex-1 min-w-0">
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
                            {selectedMarket.change_24h >= 0 ? '+' : ''}{selectedMarket.change_24h?.toFixed(2) || '0.00'}%
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Chart */}
                    <div className="h-[400px] xl:h-[450px]">
                      {selectedMarket && (
                        <CandlestickChart 
                          currentPrice={selectedMarket.current_price}
                          symbol={selectedMarket.symbol}
                        />
                      )}
                    </div>
                  </div>

                  {/* Trade History */}
                  <TradeHistory />
                </div>
              </div>
            </div>

            {/* Right Side: Trading Panel (30%) - Sticky */}
            <div className="w-80 xl:w-96 flex-shrink-0">
              <div className="sticky top-4">
                <TradingPanel />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Trading;
