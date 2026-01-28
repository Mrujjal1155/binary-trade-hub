import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, TrendingDown, Clock, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSignals } from '@/hooks/useFeatureToggles';
import { useTrading } from '@/contexts/TradingContext';
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { Badge } from '@/components/ui/badge';

const Signals: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { data: signals, isLoading: signalsLoading } = useSignals();
  const { setSelectedMarket, markets } = useTrading();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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

  const handleTradeSignal = (signal: any) => {
    const market = markets.find(m => m.symbol === signal.asset_symbol);
    if (market) {
      setSelectedMarket(market);
      navigate('/trading');
    }
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();
    if (diff <= 0) return 'Expired';
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const PageContent = () => (
    <div className="space-y-4">
      {/* Info Banner */}
      <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-foreground">AI-Powered Trading Signals</p>
            <p className="text-sm text-muted-foreground mt-1">
              Get real-time trading signals with high accuracy. Tap on any signal to trade instantly.
            </p>
          </div>
        </div>
      </div>

      {/* Signals List */}
      <div className="space-y-3">
        {signalsLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          </div>
        ) : signals && signals.length > 0 ? (
          signals.map((signal: any) => (
            <button
              key={signal.id}
              onClick={() => handleTradeSignal(signal)}
              className="w-full p-4 rounded-xl bg-card border border-border/50 hover:border-primary/30 transition-colors text-left"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    signal.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                  }`}>
                    {signal.direction === 'call' ? (
                      <TrendingUp className="w-5 h-5 text-success" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-destructive" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{signal.asset_symbol}</p>
                    <p className={`text-sm font-medium ${
                      signal.direction === 'call' ? 'text-success' : 'text-destructive'
                    }`}>
                      {signal.direction === 'call' ? 'BUY' : 'SELL'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-warning">
                    <Clock className="w-3 h-3" />
                    <span className="text-xs font-mono">{getTimeRemaining(signal.expires_at)}</span>
                  </div>
                  {signal.is_pro_only && (
                    <Badge variant="outline" className="mt-1 text-[10px]">PRO</Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Confidence</span>
                  <div className="w-20 h-2 rounded-full bg-secondary overflow-hidden">
                    <div 
                      className={`h-full ${signal.confidence >= 75 ? 'bg-success' : signal.confidence >= 50 ? 'bg-warning' : 'bg-destructive'}`}
                      style={{ width: `${signal.confidence}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-foreground">{signal.confidence}%</span>
                </div>
                <span className="text-xs text-muted-foreground">{signal.expiry_minutes} min expiry</span>
              </div>
            </button>
          ))
        ) : (
          <div className="text-center py-12">
            <Zap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground">No Active Signals</p>
            <p className="text-sm text-muted-foreground mt-1">
              New signals will appear here when available
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">Signals</h1>
          </div>
          <Badge className="bg-success/20 text-success border-success/30">
            <Zap className="w-3 h-3 mr-1" />
            NEW
          </Badge>
        </div>
      </header>

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20">
        <div className="p-4">
          <PageContent />
        </div>
        <TradingBottomNav />
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Trading Signals</h1>
              <p className="text-muted-foreground">AI-powered trading signals</p>
            </div>
            <Badge className="bg-success/20 text-success border-success/30">
              <Zap className="w-3 h-3 mr-1" />
              NEW
            </Badge>
          </div>
          <div className="max-w-4xl">
            <PageContent />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Signals;
