import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Plus, Edit, Trash2, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAdminMarkets, useToggleMarket, useDeleteMarket, AdminMarket } from '@/hooks/useAdminData';
import MarketFormDialog from '@/components/admin/MarketFormDialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const AdminMarkets: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'forex' | 'crypto' | 'otc'>('forex');
  const [editingMarket, setEditingMarket] = useState<AdminMarket | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [deletingMarket, setDeletingMarket] = useState<AdminMarket | null>(null);

  const { data: markets, isLoading } = useAdminMarkets();
  const toggleMarket = useToggleMarket();
  const deleteMarket = useDeleteMarket();

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const filteredMarkets = markets?.filter(market => market.type === activeTab) || [];

  const handleToggle = async (market: AdminMarket) => {
    await toggleMarket.mutateAsync({
      marketId: market.id,
      isActive: !market.is_active,
    });
  };

  const handleDelete = async () => {
    if (!deletingMarket) return;
    await deleteMarket.mutateAsync(deletingMarket.id);
    setDeletingMarket(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 bg-card border-b border-border items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold text-foreground">Market Management</h1>
          </div>
          <Button variant="hero" className="gap-2" onClick={() => setIsAddingNew(true)}>
            <Plus className="w-4 h-4" />
            Add Market
          </Button>
        </header>
        
        <main className="p-4 lg:p-6 space-y-6">
          {/* Tabs */}
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={activeTab === 'forex' ? 'default' : 'outline'}
              onClick={() => setActiveTab('forex')}
            >
              Forex ({markets?.filter(m => m.type === 'forex').length || 0})
            </Button>
            <Button
              variant={activeTab === 'crypto' ? 'default' : 'outline'}
              onClick={() => setActiveTab('crypto')}
            >
              Crypto ({markets?.filter(m => m.type === 'crypto').length || 0})
            </Button>
            <Button
              variant={activeTab === 'otc' ? 'default' : 'outline'}
              onClick={() => setActiveTab('otc')}
              className="gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              OTC ({markets?.filter(m => m.type === 'otc').length || 0})
            </Button>
          </div>

          {/* Markets Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="glass-card p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-10 h-10 rounded-full" />
                      <div>
                        <Skeleton className="h-5 w-24 mb-1" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                    <Skeleton className="w-8 h-8" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <Skeleton className="h-16" />
                    <Skeleton className="h-16" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-9 flex-1" />
                    <Skeleton className="h-9 w-9" />
                  </div>
                </div>
              ))
            ) : filteredMarkets.length === 0 ? (
              <div className="col-span-full p-8 text-center text-muted-foreground glass-card">
                No {activeTab} markets found. Click "Add Market" to create one.
              </div>
            ) : (
              filteredMarkets.map((market) => (
                <div key={market.id} className={`glass-card p-4 ${!market.is_active ? 'opacity-60' : ''}`}>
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
                      onClick={() => handleToggle(market)}
                      disabled={toggleMarket.isPending}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                      {market.is_active ? (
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
                        {market.current_price && market.current_price >= 1000 
                          ? `$${market.current_price.toFixed(2)}` 
                          : market.current_price?.toFixed(5) || '0'}
                      </p>
                    </div>
                    <div className="p-2 rounded-lg bg-secondary/50">
                      <p className="text-xs text-muted-foreground">Profit %</p>
                      <p className="font-mono font-medium text-success">{market.profit_percentage}%</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mb-4">
                    <Badge variant={market.is_active ? 'default' : 'secondary'}>
                      {market.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge variant="outline">{market.type.toUpperCase()}</Badge>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 gap-1"
                      onClick={() => setEditingMarket(market)}
                    >
                      <Edit className="w-3 h-3" />
                      Edit
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-destructive hover:bg-destructive/10"
                      onClick={() => setDeletingMarket(market)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      </div>

      {/* Add/Edit Market Dialog */}
      <MarketFormDialog 
        market={editingMarket}
        isNew={isAddingNew}
        onClose={() => {
          setEditingMarket(null);
          setIsAddingNew(false);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingMarket} onOpenChange={() => setDeletingMarket(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Market</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {deletingMarket?.symbol}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMarket.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminMarkets;
