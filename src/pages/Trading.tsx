import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
import CandlestickChart from '@/components/trading/CandlestickChart';
import TradingTopBar from '@/components/trading/TradingTopBar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import TradingAssetSelector from '@/components/trading/TradingAssetSelector';
import MobileTradingControls from '@/components/trading/MobileTradingControls';
import DesktopTradingPanel from '@/components/trading/DesktopTradingPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

const Trading: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const { selectedMarket } = useTrading();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [tradeAmount, setTradeAmount] = useState('100');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" />;
  if (isAdmin) return <Navigate to="/admin" />;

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
        <div className="flex-shrink-0">
          <TradingTopBar />
        </div>
        <div className="flex-1 min-h-0 max-h-[55vh] relative overflow-hidden">
          {selectedMarket && (
            <CandlestickChart 
              currentPrice={selectedMarket.current_price} 
              symbol={selectedMarket.symbol}
            />
          )}
          <TradingAssetSelector />
        </div>
        <div className="flex-shrink-0">
          <MobileTradingControls 
            amount={tradeAmount}
            onAmountChange={setTradeAmount}
          />
        </div>
        <div className="flex-shrink-0 pb-safe">
          <TradingBottomNav />
        </div>
      </div>

      {/* ==================== DESKTOP LAYOUT (Quotex Style) ==================== */}
      <div className={`hidden lg:flex h-screen transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Left: Chart (full width, edge-to-edge) */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Compact top bar */}
          <TradingTopBar />
          
          {/* Chart fills all remaining space */}
          <div className="flex-1 min-h-0 relative">
            {selectedMarket && (
              <CandlestickChart 
                currentPrice={selectedMarket.current_price}
                symbol={selectedMarket.symbol}
              />
            )}
          </div>
        </div>

        {/* Right: Narrow Compact Trading Panel */}
        <div className="w-56 xl:w-64 flex-shrink-0">
          <DesktopTradingPanel />
        </div>
      </div>
    </div>
  );
};

export default Trading;
