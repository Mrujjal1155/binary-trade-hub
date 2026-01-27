import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, TrendingUp, TrendingDown, Star } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import TradingBottomNav from '@/components/trading/TradingBottomNav';

const Market: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { markets, setSelectedMarket } = useTrading();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');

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

  const filteredMarkets = markets.filter(market => {
    const matchesSearch = market.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         market.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || market.type === activeTab;
    return matchesSearch && matchesTab;
  });

  const handleSelectMarket = (market: typeof markets[0]) => {
    setSelectedMarket(market);
    navigate('/trading');
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Market</h1>
        </div>
        
        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-secondary/50 border-border/50"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="px-4">
          <TabsList className="w-full bg-secondary/50">
            <TabsTrigger value="all" className="flex-1">All</TabsTrigger>
            <TabsTrigger value="crypto" className="flex-1">Crypto</TabsTrigger>
            <TabsTrigger value="forex" className="flex-1">Forex</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      {/* Market List */}
      <div className="p-4 space-y-2">
        {filteredMarkets.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No markets found
          </div>
        ) : (
          filteredMarkets.map((market) => (
            <button
              key={market.id}
              onClick={() => handleSelectMarket(market)}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border/50 hover:border-primary/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  market.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
                }`}>
                  <span className="font-bold text-sm">{market.symbol.split('/')[0].slice(0, 3)}</span>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-foreground">{market.symbol}</p>
                  <p className="text-xs text-muted-foreground">{market.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono font-semibold text-foreground">
                  {market.current_price >= 1000 
                    ? `$${market.current_price.toFixed(2)}` 
                    : market.current_price.toFixed(5)}
                </p>
                <div className="flex items-center justify-end gap-1">
                  {market.change_24h >= 0 ? (
                    <TrendingUp className="w-3 h-3 text-success" />
                  ) : (
                    <TrendingDown className="w-3 h-3 text-destructive" />
                  )}
                  <span className={`text-xs ${market.change_24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {market.change_24h >= 0 ? '+' : ''}{market.change_24h.toFixed(2)}%
                  </span>
                </div>
                <span className="text-[10px] text-success">{market.profit_percentage}% profit</span>
              </div>
            </button>
          ))
        )}
      </div>

      <TradingBottomNav />
    </div>
  );
};

export default Market;
