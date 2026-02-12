import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Menu, Search, CheckCircle, XCircle, Clock, Eye,
  DollarSign, Loader2, Copy, Hash
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAdminTransactions, useProcessTransaction, AdminTransaction } from '@/hooks/useAdminData';
import { Skeleton } from '@/components/ui/skeleton';

const AdminDeposits: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedTransaction, setSelectedTransaction] = useState<AdminTransaction | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);

  const { data: deposits, isLoading } = useAdminTransactions('deposit');
  const processTransaction = useProcessTransaction();

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const filteredDeposits = deposits?.filter(deposit => {
    const matchesSearch = 
      deposit.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      deposit.user?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      deposit.wallet_address?.toLowerCase().includes(search.toLowerCase()) ||
      (deposit as any).external_transaction_id?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || deposit.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const handleProcess = async () => {
    if (!selectedTransaction || !actionType) return;

    await processTransaction.mutateAsync({
      transactionId: selectedTransaction.id,
      status: actionType === 'approve' ? 'approved' : 'rejected',
      adminNote,
      userId: selectedTransaction.user_id,
      amount: selectedTransaction.amount,
      type: 'deposit',
    });

    setSelectedTransaction(null);
    setAdminNote('');
    setActionType(null);
  };

  const openProcessDialog = (tx: AdminTransaction, action: 'approve' | 'reject') => {
    setSelectedTransaction(tx);
    setActionType(action);
    setAdminNote('');
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'approved':
        return <Badge variant="outline" className="bg-success/10 text-success border-success/20"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return null;
    }
  };

  // Mobile Deposit Card Component
  const DepositCard = ({ deposit }: { deposit: AdminTransaction }) => (
    <div className="p-4 rounded-xl bg-card border border-border/50 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="font-medium text-foreground">{deposit.user?.full_name || 'Unknown'}</p>
            <p className="text-xs text-muted-foreground truncate max-w-[150px]">{deposit.user?.email}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono font-bold text-success">${deposit.amount.toLocaleString()}</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 text-sm flex-wrap">
        <Badge variant={(deposit as any).payment_method === 'nowpaybd' ? 'default' : 'secondary'}>
          {(deposit as any).payment_method === 'nowpaybd' ? 'NowPayBD' : 
           (deposit as any).payment_method === 'nagad' ? 'Nagad' :
           (deposit as any).payment_method === 'manual' ? 'Manual' : 'Crypto'}
        </Badge>
        <span className="text-xs text-muted-foreground truncate">
          {deposit.network || 'N/A'}
        </span>
      </div>

      {(deposit as any).external_transaction_id && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 border border-border/30">
          <Hash className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <code className="text-[11px] font-mono text-muted-foreground break-all flex-1">
            {(deposit as any).external_transaction_id}
          </code>
          <button
            onClick={() => {
              navigator.clipboard.writeText((deposit as any).external_transaction_id);
              toast.success('TRX Hash copied!');
            }}
            className="p-1 hover:bg-muted/50 rounded transition-colors shrink-0"
          >
            <Copy className="w-3 h-3 text-muted-foreground" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getStatusBadge(deposit.status)}
          <span className="text-xs text-muted-foreground">
            {deposit.created_at ? new Date(deposit.created_at).toLocaleDateString() : 'N/A'}
          </span>
        </div>
        {deposit.status === 'pending' ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="bg-success/10 text-success hover:bg-success/20 border-success/20 h-8 w-8 p-0"
              onClick={() => openProcessDialog(deposit, 'approve')}
            >
              <CheckCircle className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20 h-8 w-8 p-0"
              onClick={() => openProcessDialog(deposit, 'reject')}
            >
              <XCircle className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
            <Eye className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-success" />
              <h1 className="text-xl font-bold admin-gradient-text">Deposit Management</h1>
            </div>
          </div>
        </header>

        {/* Mobile Header Info */}
        <div className="lg:hidden px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-5 h-5 text-success" />
            <h1 className="text-lg font-bold text-foreground">Deposit Management</h1>
          </div>
          <p className="text-sm text-muted-foreground">{deposits?.length || 0} total deposits</p>
        </div>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Filters */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by user or wallet address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/50 border-border/50"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                  className="whitespace-nowrap"
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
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
                  <Skeleton className="h-6 w-full mb-3" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ))
            ) : filteredDeposits.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No deposits found
              </div>
            ) : (
              filteredDeposits.map((deposit) => (
                <DepositCard key={deposit.id} deposit={deposit} />
              ))
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">User</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Amount</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Method</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Network</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">TRX Hash</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Date</th>
                    <th className="text-right p-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border/50">
                        <td className="p-4"><Skeleton className="h-10 w-40" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-32" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="p-4"><Skeleton className="h-8 w-24" /></td>
                      </tr>
                    ))
                  ) : filteredDeposits.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        No deposits found
                      </td>
                    </tr>
                  ) : (
                    filteredDeposits.map((deposit) => (
                      <tr key={deposit.id} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">
                                {deposit.user?.full_name?.charAt(0) || deposit.user?.email?.charAt(0) || '?'}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{deposit.user?.full_name || 'Unknown'}</p>
                              <p className="text-sm text-muted-foreground">{deposit.user?.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-mono font-bold text-success">${deposit.amount.toLocaleString()}</span>
                        </td>
                        <td className="p-4">
                          <Badge variant={(deposit as any).payment_method === 'nowpaybd' ? 'default' : (deposit as any).payment_method === 'manual' ? 'outline' : 'secondary'}>
                            {(deposit as any).payment_method === 'nowpaybd' ? 'NowPayBD' : 
                             (deposit as any).payment_method === 'nagad' ? 'Nagad' :
                             (deposit as any).payment_method === 'manual' ? 'Manual' : 'Crypto'}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-xs text-muted-foreground">
                            {deposit.network || 'N/A'}
                          </span>
                        </td>
                        <td className="p-4">
                          {(deposit as any).external_transaction_id ? (
                            <div className="flex items-center gap-1.5 max-w-[200px]">
                              <code className="font-mono text-xs text-muted-foreground truncate">
                                {(deposit as any).external_transaction_id}
                              </code>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText((deposit as any).external_transaction_id);
                                  toast.success('TRX Hash copied!');
                                }}
                                className="p-1 hover:bg-muted/50 rounded transition-colors shrink-0"
                              >
                                <Copy className="w-3 h-3 text-muted-foreground" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="p-4">
                          {getStatusBadge(deposit.status)}
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {deposit.created_at ? new Date(deposit.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="p-4 text-right">
                          {deposit.status === 'pending' ? (
                            <div className="flex gap-2 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                className="bg-success/10 text-success hover:bg-success/20 border-success/20"
                                onClick={() => openProcessDialog(deposit, 'approve')}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20"
                                onClick={() => openProcessDialog(deposit, 'reject')}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="ghost">
                              <Eye className="w-4 h-4" />
                            </Button>
                          )}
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

      {/* Process Transaction Dialog */}
      <Dialog open={!!selectedTransaction && !!actionType} onOpenChange={() => {
        setSelectedTransaction(null);
        setActionType(null);
      }}>
        <DialogContent className="max-w-[90vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' ? 'Approve Deposit' : 'Reject Deposit'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 rounded-lg bg-secondary/50">
              <div className="flex justify-between mb-2">
                <span className="text-muted-foreground">User</span>
                <span className="font-medium">{selectedTransaction?.user?.full_name || selectedTransaction?.user?.email}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-mono font-bold text-success">${selectedTransaction?.amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-muted-foreground">Network</span>
                <span>{selectedTransaction?.network || 'N/A'}</span>
              </div>
              {(selectedTransaction as any)?.external_transaction_id && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">TRX Hash</span>
                  <div className="flex items-center gap-1.5">
                    <code className="font-mono text-xs text-foreground max-w-[180px] truncate">
                      {(selectedTransaction as any).external_transaction_id}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText((selectedTransaction as any).external_transaction_id);
                        toast.success('Copied!');
                      }}
                      className="p-1 hover:bg-muted/50 rounded"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Admin Note (Optional)</label>
              <Textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Add a note about this transaction..."
                className="bg-secondary/50"
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => {
              setSelectedTransaction(null);
              setActionType(null);
            }} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant={actionType === 'approve' ? 'default' : 'destructive'}
              onClick={handleProcess}
              disabled={processTransaction.isPending}
              className="w-full sm:w-auto"
            >
              {processTransaction.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {actionType === 'approve' ? 'Approve Deposit' : 'Reject Deposit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDeposits;
