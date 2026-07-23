import React, { useEffect, useState } from 'react';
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
  const [isDesktopLayout, setIsDesktopLayout] = useState(() => window.matchMedia('(min-width: 1024px)').matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const updateLayout = () => setIsDesktopLayout(mediaQuery.matches);
    updateLayout();
    mediaQuery.addEventListener('change', updateLayout);

    return () => mediaQuery.removeEventListener('change', updateLayout);
  }, []);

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

      {isDesktopLayout ? (
        <div className={`flex h-screen transition-all duration-300 gap-px bg-border/20 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
          <div className="flex-1 min-w-0 flex flex-col bg-background">
            <TradingTopBar />
            <div className="flex-1 min-h-0 relative">
              {selectedMarket && (
                <CandlestickChart
                  currentPrice={selectedMarket.current_price}
                  symbol={selectedMarket.symbol}
                />
              )}
            </div>
          </div>

          <div className="w-64 xl:w-72 2xl:w-80 flex-shrink-0 bg-background">
            <DesktopTradingPanel />
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-[100dvh] pb-16">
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
      )}
    </div>
  );
};

export default Trading;
