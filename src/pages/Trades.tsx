import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, TrendingDown, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading, Trade } from '@/contexts/TradingContext';
import AppSidebar from '@/components/dashboard/AppSidebar';

import TradeDetailsDialog from '@/components/trading/TradeDetailsDialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

const Trades: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { trades } = useTrading();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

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

  const openTrades = trades.filter(t => t.status === 'open');
  const wonTrades = trades.filter(t => t.status === 'won');
  const lostTrades = trades.filter(t => t.status === 'lost');
  const refundTrades = trades.filter(t => t.status === 'refund');

  const handleTradeClick = (trade: Trade) => {
    setSelectedTrade(trade);
    setDialogOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'won':
        return <Badge className="bg-success/20 text-success border-success/30"><CheckCircle className="w-3 h-3 mr-1" />Won</Badge>;
      case 'lost':
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30"><XCircle className="w-3 h-3 mr-1" />Lost</Badge>;
      default:
        return <Badge className="bg-primary/20 text-primary border-primary/30"><Clock className="w-3 h-3 mr-1" />Open</Badge>;
    }
  };

  const TradeList = ({ items }: { items: typeof trades }) => (
    <div className="space-y-2">
      {items.length > 0 ? (
        items.map((trade) => (
          <div 
            key={trade.id} 
            onClick={() => handleTradeClick(trade)}
            className="p-4 rounded-xl bg-card border border-border/50 cursor-pointer hover:bg-secondary/30 active:scale-[0.99] transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  trade.direction === 'call' ? 'bg-success/20' : 'bg-destructive/20'
                }`}>
                  {trade.direction === 'call' ? (
                    <TrendingUp className="w-5 h-5 text-success" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-destructive" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">{trade.market_symbol}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(trade.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-foreground">${trade.amount.toFixed(2)}</p>
                {trade.status === 'won' && trade.profit !== undefined && trade.profit > 0 && (
                  <p className="text-xs font-bold text-success">+${trade.profit.toFixed(2)}</p>
                )}
                {trade.status === 'lost' && (
                  <p className="text-xs font-bold text-destructive">-${trade.amount.toFixed(2)}</p>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStatusBadge(trade.status)}
                <Badge variant="outline" className="text-[10px]">
                  {trade.is_demo ? 'Demo' : 'Real'}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground">
                Entry: {trade.entry_price >= 1000 ? trade.entry_price.toFixed(2) : trade.entry_price.toFixed(5)}
                {trade.exit_price && ` → Exit: ${trade.exit_price >= 1000 ? trade.exit_price.toFixed(2) : trade.exit_price.toFixed(5)}`}
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          No trades found
        </div>
      )}
    </div>
  );

  const PageContent = () => (
    <Tabs defaultValue="all">
      <div className="sticky top-0 z-10 bg-background pb-2 lg:relative">
        <TabsList className="w-full bg-secondary/50 mb-2">
          <TabsTrigger value="all" className="flex-1 text-xs sm:text-sm">All ({trades.length})</TabsTrigger>
          <TabsTrigger value="open" className="flex-1 text-xs sm:text-sm">Open ({openTrades.length})</TabsTrigger>
          <TabsTrigger value="won" className="flex-1 text-xs sm:text-sm">Won ({wonTrades.length})</TabsTrigger>
          <TabsTrigger value="lost" className="flex-1 text-xs sm:text-sm">Lost ({lostTrades.length})</TabsTrigger>
          <TabsTrigger value="refund" className="flex-1 text-xs sm:text-sm">Refund ({refundTrades.length})</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="all">
        <TradeList items={trades} />
      </TabsContent>

      <TabsContent value="open">
        <TradeList items={openTrades} />
      </TabsContent>

      <TabsContent value="won">
        <TradeList items={wonTrades} />
      </TabsContent>

      <TabsContent value="lost">
        <TradeList items={lostTrades} />
      </TabsContent>

      <TabsContent value="refund">
        <TradeList items={refundTrades} />
      </TabsContent>
    </Tabs>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Trade History" description="View your complete trade history, open positions and results." path="/trades" noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />




      {/* Mobile Layout */}
      <div className="lg:hidden pb-24 pt-16">
        <div className="px-4">
          <PageContent />
        </div>
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Trade History</h1>
            <p className="text-muted-foreground">View all your trading activity</p>
          </div>
          <div className="max-w-4xl">
            <PageContent />
          </div>
        </main>
      </div>

      {/* Trade Details Dialog */}
      <TradeDetailsDialog 
        trade={selectedTrade} 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)} 
      />
    </div>
  );
};

export default Trades;
