import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import DashboardSidebar from '@/components/dashboard/DashboardSidebar';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import CandlestickChart from '@/components/trading/CandlestickChart';
import MarketSelector from '@/components/trading/MarketSelector';
import TradingPanel from '@/components/trading/TradingPanel';
import TradeHistory from '@/components/trading/TradeHistory';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

const Trading: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { selectedMarket } = useTrading();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (isAdmin) {
    return <Navigate to="/admin" />;
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <DashboardHeader onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} />
        
        <main className="p-4 lg:p-6">
          <div className="grid lg:grid-cols-12 gap-4">
            {/* Market Selector */}
            <div className="lg:col-span-3 xl:col-span-2">
              <MarketSelector />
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
                        {selectedMarket.currentPrice >= 1000 
                          ? `$${selectedMarket.currentPrice.toFixed(2)}` 
                          : selectedMarket.currentPrice.toFixed(5)}
                      </p>
                      <p className={`text-sm ${selectedMarket.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {selectedMarket.change24h >= 0 ? '+' : ''}{selectedMarket.change24h.toFixed(2)}%
                      </p>
                    </div>
                  )}
                </div>

                {/* Chart */}
                <div className="h-[400px]">
                  {selectedMarket && <CandlestickChart currentPrice={selectedMarket.currentPrice} />}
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
    </div>
  );
};

export default Trading;
