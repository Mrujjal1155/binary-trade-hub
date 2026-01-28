import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Search, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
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
            <h1 className="text-xl font-bold text-foreground">Trade Management</h1>
          </div>
        </header>
        
        <main className="p-4 lg:p-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-card p-4">
              <p className="text-sm text-muted-foreground">Total Trades</p>
              <p className="text-2xl font-bold text-foreground">{stats.total}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-sm text-muted-foreground">Open</p>
              <p className="text-2xl font-bold text-primary">{stats.open}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-sm text-muted-foreground">Won / Lost</p>
              <p className="text-2xl font-bold">
                <span className="text-success">{stats.won}</span>
                <span className="text-muted-foreground mx-1">/</span>
                <span className="text-destructive">{stats.lost}</span>
              </p>
            </div>
            <div className="glass-card p-4">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-warning" />
                <p className="text-sm text-muted-foreground">Refunds</p>
              </div>
              <p className="text-2xl font-bold text-warning">{stats.refund}</p>
              <p className="text-xs text-muted-foreground">${stats.refundAmount.toLocaleString()}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-sm text-muted-foreground">Real Volume</p>
              <p className="text-2xl font-bold text-success">${stats.realVolume.toLocaleString()}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by symbol or user..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/50 border-border/50"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {(['all', 'open', 'won', 'lost', 'refund'] as const).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                  className={status === 'refund' && statusFilter === status ? 'bg-warning hover:bg-warning/90' : ''}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                  {status === 'refund' && stats.refund > 0 && (
                    <span className="ml-1.5 text-xs">({stats.refund})</span>
                  )}
                </Button>
              ))}
              <div className="w-px bg-border" />
              {(['all', 'demo', 'real'] as const).map((type) => (
                <Button
                  key={type}
                  variant={typeFilter === type ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTypeFilter(type)}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Trades Table */}
          <div className="glass-card overflow-hidden">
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
