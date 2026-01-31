import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Search, TrendingUp, TrendingDown, RefreshCw, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAdminTrades } from '@/hooks/useAdminData';
import { Skeleton } from '@/components/ui/skeleton';

const AdminTrades: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'won' | 'lost' | 'refund'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'demo' | 'real'>('all');

  const { data: trades, isLoading } = useAdminTrades();

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const filteredTrades = trades?.filter(trade => {
    const matchesSearch = 
      trade.market_symbol.toLowerCase().includes(search.toLowerCase()) ||
      trade.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      trade.user?.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || trade.status === statusFilter;
    const matchesType = 
      typeFilter === 'all' ||
      (typeFilter === 'demo' && trade.is_demo) ||
      (typeFilter === 'real' && !trade.is_demo);
    return matchesSearch && matchesStatus && matchesType;
  }) || [];

  // Calculate stats
  const stats = {
    total: trades?.length || 0,
    open: trades?.filter(t => t.status === 'open').length || 0,
    won: trades?.filter(t => t.status === 'won').length || 0,
    lost: trades?.filter(t => t.status === 'lost').length || 0,
    refund: trades?.filter(t => t.status === 'refund').length || 0,
    demoVolume: trades?.filter(t => t.is_demo).reduce((sum, t) => sum + t.amount, 0) || 0,
    realVolume: trades?.filter(t => !t.is_demo).reduce((sum, t) => sum + t.amount, 0) || 0,
    refundAmount: trades?.filter(t => t.status === 'refund').reduce((sum, t) => sum + t.amount, 0) || 0,
  };

  // Mobile Trade Card Component
  const TradeCard = ({ trade }: { trade: typeof filteredTrades[0] }) => (
    <div className="p-4 rounded-xl bg-card border border-border/50 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            trade.direction === 'call' ? 'bg-success/10' : 'bg-destructive/10'
          }`}>
            {trade.direction === 'call' 
              ? <TrendingUp className="w-5 h-5 text-success" />
              : <TrendingDown className="w-5 h-5 text-destructive" />
            }
          </div>
          <div>
            <p className="font-semibold text-foreground">{trade.market_symbol}</p>
            <p className="text-xs text-muted-foreground">{trade.user?.full_name || trade.user?.email}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono font-bold text-foreground">${trade.amount}</p>
          {trade.status === 'won' && trade.profit && (
            <p className="text-xs font-bold text-success">+${trade.profit.toFixed(2)}</p>
          )}
          {trade.status === 'lost' && (
            <p className="text-xs font-bold text-destructive">-${trade.amount.toFixed(2)}</p>
          )}
          {trade.status === 'refund' && (
            <p className="text-xs font-bold text-warning">+${trade.amount.toFixed(2)}</p>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="p-2 rounded-lg bg-secondary/30">
          <p className="text-muted-foreground text-xs">Entry</p>
          <p className="font-mono text-foreground text-sm">
            {trade.entry_price >= 1000 ? `$${trade.entry_price.toFixed(2)}` : trade.entry_price.toFixed(5)}
          </p>
        </div>
        <div className="p-2 rounded-lg bg-secondary/30">
          <p className="text-muted-foreground text-xs">Exit</p>
          <p className="font-mono text-foreground text-sm">
            {trade.exit_price 
              ? (trade.exit_price >= 1000 ? `$${trade.exit_price.toFixed(2)}` : trade.exit_price.toFixed(5))
              : '-'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge 
            variant="outline"
            className={
              trade.status === 'won' ? 'bg-success/10 text-success border-success/20' :
              trade.status === 'lost' ? 'bg-destructive/10 text-destructive border-destructive/20' :
              trade.status === 'refund' ? 'bg-warning/10 text-warning border-warning/20' :
              'bg-primary/10 text-primary border-primary/20'
            }
          >
            {trade.status?.charAt(0).toUpperCase() + (trade.status?.slice(1) || '')}
          </Badge>
          <Badge variant={trade.is_demo ? 'secondary' : 'outline'} className={!trade.is_demo ? 'bg-warning/10 text-warning border-warning/20' : ''}>
            {trade.is_demo ? 'Demo' : 'Real'}
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          {trade.created_at ? new Date(trade.created_at).toLocaleDateString() : 'N/A'}
        </span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-card border-b border-border items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold text-foreground">Trade Management</h1>
          </div>
        </header>

        {/* Mobile Header Info */}
        <div className="lg:hidden px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold text-foreground">Trade Management</h1>
          </div>
        </div>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4">
            <div className="glass-card p-3 lg:p-4">
              <p className="text-xs lg:text-sm text-muted-foreground">Total</p>
              <p className="text-xl lg:text-2xl font-bold text-foreground">{stats.total}</p>
            </div>
            <div className="glass-card p-3 lg:p-4">
              <p className="text-xs lg:text-sm text-muted-foreground">Open</p>
              <p className="text-xl lg:text-2xl font-bold text-primary">{stats.open}</p>
            </div>
            <div className="glass-card p-3 lg:p-4">
              <p className="text-xs lg:text-sm text-muted-foreground">Won / Lost</p>
              <p className="text-xl lg:text-2xl font-bold">
                <span className="text-success">{stats.won}</span>
                <span className="text-muted-foreground mx-1">/</span>
                <span className="text-destructive">{stats.lost}</span>
              </p>
            </div>
            <div className="glass-card p-3 lg:p-4">
              <div className="flex items-center gap-1">
                <RefreshCw className="w-3 h-3 lg:w-4 lg:h-4 text-warning" />
                <p className="text-xs lg:text-sm text-muted-foreground">Refunds</p>
              </div>
              <p className="text-xl lg:text-2xl font-bold text-warning">{stats.refund}</p>
            </div>
            <div className="glass-card p-3 lg:p-4 col-span-2 lg:col-span-1">
              <p className="text-xs lg:text-sm text-muted-foreground">Real Volume</p>
              <p className="text-xl lg:text-2xl font-bold text-success">${stats.realVolume.toLocaleString()}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by symbol or user..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/50 border-border/50"
              />
            </div>
            <div className="flex gap-2 flex-wrap overflow-x-auto pb-1">
              {(['all', 'open', 'won', 'lost', 'refund'] as const).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                  className={`whitespace-nowrap ${status === 'refund' && statusFilter === status ? 'bg-warning hover:bg-warning/90' : ''}`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Button>
              ))}
              <div className="w-px bg-border hidden lg:block" />
              {(['all', 'demo', 'real'] as const).map((type) => (
                <Button
                  key={type}
                  variant={typeFilter === type ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTypeFilter(type)}
                  className="whitespace-nowrap"
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden space-y-3">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-4 rounded-xl bg-card border border-border/50">
                  <Skeleton className="h-10 w-full mb-3" />
                  <Skeleton className="h-16 w-full mb-3" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ))
            ) : filteredTrades.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No trades found
              </div>
            ) : (
              filteredTrades.slice(0, 50).map((trade) => (
                <TradeCard key={trade.id} trade={trade} />
              ))
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Trade</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">User</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Amount</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Direction</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Entry</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Exit</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">P/L</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Type</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border/50">
                        <td className="p-4"><Skeleton className="h-8 w-24" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-32" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-12" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-12" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-24" /></td>
                      </tr>
                    ))
                  ) : filteredTrades.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-muted-foreground">
                        No trades found
                      </td>
                    </tr>
                  ) : (
                    filteredTrades.map((trade) => (
                      <tr key={trade.id} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              trade.direction === 'call' ? 'bg-success/10' : 'bg-destructive/10'
                            }`}>
                              {trade.direction === 'call' 
                                ? <TrendingUp className="w-4 h-4 text-success" />
                                : <TrendingDown className="w-4 h-4 text-destructive" />
                              }
                            </div>
                            <span className="font-medium text-foreground">{trade.market_symbol}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div>
                            <p className="text-sm font-medium text-foreground">{trade.user?.full_name || 'Unknown'}</p>
                            <p className="text-xs text-muted-foreground">{trade.user?.email}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-foreground">${trade.amount}</span>
                        </td>
                        <td className="p-4">
                          <Badge variant={trade.direction === 'call' ? 'default' : 'destructive'}>
                            {trade.direction.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-sm text-foreground">
                            {trade.entry_price >= 1000 
                              ? `$${trade.entry_price.toFixed(2)}` 
                              : trade.entry_price.toFixed(5)}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-sm text-foreground">
                            {trade.exit_price 
                              ? (trade.exit_price >= 1000 
                                  ? `$${trade.exit_price.toFixed(2)}` 
                                  : trade.exit_price.toFixed(5))
                              : '-'}
                          </span>
                        </td>
                        <td className="p-4">
                          <Badge 
                            variant="outline"
                            className={
                              trade.status === 'won' ? 'bg-success/10 text-success border-success/20' :
                              trade.status === 'lost' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                              trade.status === 'refund' ? 'bg-warning/10 text-warning border-warning/20' :
                              'bg-primary/10 text-primary border-primary/20'
                            }
                          >
                            {trade.status?.charAt(0).toUpperCase() + (trade.status?.slice(1) || '')}
                          </Badge>
                        </td>
                        <td className="p-4">
                          {trade.status === 'won' ? (
                            <span className="font-mono text-success">+${trade.profit?.toFixed(2)}</span>
                          ) : trade.status === 'lost' ? (
                            <span className="font-mono text-destructive">-${trade.amount.toFixed(2)}</span>
                          ) : trade.status === 'refund' ? (
                            <span className="font-mono text-warning">+${trade.amount.toFixed(2)}</span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="p-4">
                          <Badge variant={trade.is_demo ? 'secondary' : 'outline'} className={!trade.is_demo ? 'bg-warning/10 text-warning border-warning/20' : ''}>
                            {trade.is_demo ? 'Demo' : 'Real'}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {trade.created_at ? new Date(trade.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminTrades;
