import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
import ProfessionalChart from '@/components/trading/ProfessionalChart';
import CandlestickChart from '@/components/trading/CandlestickChart';
import MarketSelector from '@/components/trading/MarketSelector';
import TradingPanel from '@/components/trading/TradingPanel';
import TradeHistory from '@/components/trading/TradeHistory';
import TradingTopBar from '@/components/trading/TradingTopBar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import TradingAssetSelector from '@/components/trading/TradingAssetSelector';
import TradingSettingsPanel from '@/components/trading/TradingSettingsPanel';
import TradingActionButtons from '@/components/trading/TradingActionButtons';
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

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col h-screen">
        {/* Top Bar */}
        <TradingTopBar />

        {/* Chart Section - Main Area */}
        <div className="flex-1 relative overflow-hidden">
          {selectedMarket && (
            <ProfessionalChart showPendingTrades={showPendingTrades} />
          )}
          
          {/* Floating Asset Selector */}
          <TradingAssetSelector 
            showPendingTrades={showPendingTrades}
            onTogglePendingTrades={() => setShowPendingTrades(!showPendingTrades)}
          />
        </div>

        {/* Trade Settings Panel */}
        <TradingSettingsPanel 
          amount={tradeAmount}
          onAmountChange={setTradeAmount}
        />

        {/* Action Buttons */}
        <TradingActionButtons amount={tradeAmount} />

        {/* Bottom Navigation */}
        <TradingBottomNav />
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="grid grid-cols-12 gap-4">
            {/* Market Selector */}
            <div className="col-span-3 xl:col-span-2">
              <div className="glass-card p-4 h-full">
                <MarketSelector />
              </div>
            </div>

            {/* Chart */}
            <div className="col-span-6 xl:col-span-7">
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
            <div className="col-span-3">
              <TradingPanel />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Trading;
