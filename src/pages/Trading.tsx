import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate } from 'react-router-dom';
import AppSidebar from '@/components/dashboard/AppSidebar';
import CandlestickChart from '@/components/trading/CandlestickChart';
import TradingTopBar from '@/components/trading/TradingTopBar';
import TradingAssetSelector from '@/components/trading/TradingAssetSelector';
import MobileTradingControls from '@/components/trading/MobileTradingControls';
import DesktopTradingPanel from '@/components/trading/DesktopTradingPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useServerTimeSync } from '@/hooks/useServerTimeSync';

const Trading: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const { selectedMarket } = useTrading();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [tradeAmount, setTradeAmount] = useState('100');

  // Initialize server time sync for OTC price synchronization
  useServerTimeSync();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-b-primary/40 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" />;
  if (isAdmin) return <Navigate to="/admin" />;

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Trading" description="Trade binary options on Forex and Crypto markets with real-time charts, instant execution and up to 90% profit." path="/trading" breadcrumbs={[{ name: 'Home', path: '/' }, { name: 'Trading', path: '/trading' }]} />
      {/* Shared Navigation - Desktop Sidebar + Mobile Header & Bottom Nav */}
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />

      {/* ==================== MOBILE LAYOUT ==================== */}
      <div className="lg:hidden flex flex-col h-[100dvh] pb-16">
        {/* Trading-specific top bar (below mobile header) */}
        <div className="flex-shrink-0">
          <TradingTopBar />
        </div>
        <div className="flex-1 min-h-0 relative overflow-hidden">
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
