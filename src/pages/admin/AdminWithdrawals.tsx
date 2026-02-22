import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Menu, Search, CheckCircle, XCircle, Clock, Eye,
  ArrowDownLeft, Loader2, AlertTriangle
} from 'lucide-react';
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
import { useAdminTransactions, useProcessTransaction, useAdminUsers, AdminTransaction } from '@/hooks/useAdminData';
import { Skeleton } from '@/components/ui/skeleton';

const AdminWithdrawals: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedTransaction, setSelectedTransaction] = useState<AdminTransaction | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);

  const { data: withdrawals, isLoading } = useAdminTransactions('withdrawal');
  const { data: users } = useAdminUsers();
  const processTransaction = useProcessTransaction();

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const filteredWithdrawals = withdrawals?.filter(withdrawal => {
    const matchesSearch = 
      withdrawal.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      withdrawal.user?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      withdrawal.wallet_address?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || withdrawal.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const getUserBalance = (userId: string) => {
    const user = users?.find(u => u.id === userId);
    return user?.wallet?.real_balance || 0;
  };

  const handleProcess = async () => {
    if (!selectedTransaction || !actionType) return;

    // Check if user has sufficient balance for approval
    if (actionType === 'approve') {
      const userBalance = getUserBalance(selectedTransaction.user_id);
      if (userBalance < selectedTransaction.amount) {
        setAdminNote(`Insufficient balance. User has $${userBalance.toFixed(2)}`);
        return;
      }
    }

    await processTransaction.mutateAsync({
      transactionId: selectedTransaction.id,
      status: actionType === 'approve' ? 'approved' : 'rejected',
      adminNote,
      userId: selectedTransaction.user_id,
      amount: selectedTransaction.amount,
      type: 'withdrawal',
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

  return (
    <div className="min-h-screen admin-layout">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <header className="hidden lg:flex h-16 admin-header items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <ArrowDownLeft className="w-5 h-5 text-destructive" />
              <h1 className="text-xl font-bold admin-gradient-text">Withdrawal Management</h1>
            </div>
          </div>
        </header>
        
        <main className="p-4 lg:p-6 space-y-6">
          {/* Warning Banner */}
          <div className="flex items-center gap-3 p-4 rounded-lg bg-warning/10 border border-warning/20">
            <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
            <p className="text-sm text-muted-foreground">
              Please verify user wallet addresses carefully before approving withdrawals. All approved withdrawals will deduct from user's real balance.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by user or wallet address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/50 border-border/50"
              />
            </div>
            <div className="flex gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Withdrawals Table */}
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">User</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Amount</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">User Balance</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Network</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Wallet Address</th>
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
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-32" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-20" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="p-4"><Skeleton className="h-8 w-24" /></td>
                      </tr>
                    ))
                  ) : filteredWithdrawals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        No withdrawals found
                      </td>
                    </tr>
                  ) : (
                    filteredWithdrawals.map((withdrawal) => {
                      const userBalance = getUserBalance(withdrawal.user_id);
                      const hasSufficientBalance = userBalance >= withdrawal.amount;

                      return (
                        <tr key={withdrawal.id} className="border-b border-border/50 hover:bg-secondary/30">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium text-primary">
                                  {withdrawal.user?.full_name?.charAt(0) || withdrawal.user?.email?.charAt(0) || '?'}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{withdrawal.user?.full_name || 'Unknown'}</p>
                                <p className="text-sm text-muted-foreground">{withdrawal.user?.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="font-mono font-bold text-destructive">-${withdrawal.amount.toLocaleString()}</span>
                          </td>
                          <td className="p-4">
                            <span className={`font-mono ${hasSufficientBalance ? 'text-foreground' : 'text-destructive'}`}>
                              ${userBalance.toLocaleString()}
                            </span>
                            {!hasSufficientBalance && withdrawal.status === 'pending' && (
                              <p className="text-xs text-destructive">Insufficient</p>
                            )}
                          </td>
                          <td className="p-4">
                            <Badge variant="secondary">{withdrawal.network || 'N/A'}</Badge>
                          </td>
                          <td className="p-4">
                            <span className="font-mono text-xs text-muted-foreground">
                              {withdrawal.wallet_address 
                                ? `${withdrawal.wallet_address.slice(0, 8)}...${withdrawal.wallet_address.slice(-6)}` 
                                : 'N/A'}
                            </span>
                          </td>
                          <td className="p-4">
                            {getStatusBadge(withdrawal.status)}
                          </td>
                          <td className="p-4 text-sm text-muted-foreground">
                            {withdrawal.created_at ? new Date(withdrawal.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="p-4 text-right">
                            {withdrawal.status === 'pending' ? (
                              <div className="flex gap-2 justify-end">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="bg-success/10 text-success hover:bg-success/20 border-success/20"
                                  onClick={() => openProcessDialog(withdrawal, 'approve')}
                                  disabled={!hasSufficientBalance}
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20"
                                  onClick={() => openProcessDialog(withdrawal, 'reject')}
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
                      );
                    })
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' ? 'Approve Withdrawal' : 'Reject Withdrawal'}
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
                <span className="font-mono font-bold text-destructive">-${selectedTransaction?.amount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-muted-foreground">Network</span>
                <span>{selectedTransaction?.network}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Wallet</span>
                <span className="font-mono text-xs">{selectedTransaction?.wallet_address}</span>
              </div>
            </div>

            {actionType === 'approve' && (
              <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                <p className="text-sm text-muted-foreground">
                  <AlertTriangle className="w-4 h-4 inline mr-1" /> This will deduct ${selectedTransaction?.amount.toLocaleString()} from the user's real balance.
                </p>
              </div>
            )}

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
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setSelectedTransaction(null);
              setActionType(null);
            }}>
              Cancel
            </Button>
            <Button
              variant={actionType === 'approve' ? 'default' : 'destructive'}
              onClick={handleProcess}
              disabled={processTransaction.isPending}
            >
              {processTransaction.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {actionType === 'approve' ? 'Approve Withdrawal' : 'Reject Withdrawal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminWithdrawals;
