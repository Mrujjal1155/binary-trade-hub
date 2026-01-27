import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Plus, Edit, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { allMarkets } from '@/data/mockData';
import { Market } from '@/types/trading';
import { toast } from 'sonner';

const AdminMarkets: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [markets, setMarkets] = useState<Market[]>(allMarkets);
  const [activeTab, setActiveTab] = useState<'forex' | 'crypto'>('forex');

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const toggleMarket = (marketId: string) => {
    setMarkets(prev => prev.map(market => 
      market.id === marketId ? { ...market, isActive: !market.isActive } : market
    ));
    toast.success('Market status updated');
  };

  const filteredMarkets = markets.filter(market => market.type === activeTab);

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Header */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold text-foreground">Market Management</h1>
          </div>
          <Button variant="hero" className="gap-2">
            <Plus className="w-4 h-4" />
            Add Market
          </Button>
        </header>
        
        <main className="p-4 lg:p-6 space-y-6">
          {/* Tabs */}
          <div className="flex gap-2">
            <Button
              variant={activeTab === 'forex' ? 'default' : 'outline'}
              onClick={() => setActiveTab('forex')}
            >
              Forex Pairs
            </Button>
            <Button
              variant={activeTab === 'crypto' ? 'default' : 'outline'}
              onClick={() => setActiveTab('crypto')}
            >
              Crypto Pairs
            </Button>
          </div>

          {/* Markets Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMarkets.map((market) => (
              <div key={market.id} className={`glass-card p-4 ${!market.isActive ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      market.type === 'crypto' ? 'bg-warning/10 text-warning' : 'bg-primary/10 text-primary'
                    }`}>
                      <span className="font-bold text-sm">{market.symbol.split('/')[0].slice(0, 3)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{market.symbol}</p>
                      <p className="text-xs text-muted-foreground">{market.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleMarket(market.id)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {market.isActive ? (
                      <ToggleRight className="w-8 h-8 text-success" />
                    ) : (
                      <ToggleLeft className="w-8 h-8" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="p-2 rounded-lg bg-secondary/50">
                    <p className="text-xs text-muted-foreground">Current Price</p>
                    <p className="font-mono font-medium text-foreground">
                      {market.currentPrice >= 1000 
                        ? `$${market.currentPrice.toFixed(2)}` 
                        : market.currentPrice.toFixed(5)}
                    </p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary/50">
                    <p className="text-xs text-muted-foreground">Profit %</p>
                    <p className="font-mono font-medium text-success">{market.profitPercentage}%</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 gap-1">
                    <Edit className="w-3 h-3" />
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminMarkets;
