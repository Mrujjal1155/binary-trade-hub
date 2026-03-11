import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, Search, Filter, UserCheck, UserX, Eye, Ban, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAdminUsers, AdminUser } from '@/hooks/useAdminData';
import EnhancedUserDetailsDialog from '@/components/admin/EnhancedUserDetailsDialog';
import { Skeleton } from '@/components/ui/skeleton';

const AdminUsers: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  const { data: users, isLoading } = useAdminUsers();

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const filteredUsers = users?.filter(user => {
    const matchesSearch = 
      user.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = 
      statusFilter === 'all' ||
      (statusFilter === 'active' && !user.is_blocked) ||
      (statusFilter === 'blocked' && user.is_blocked);

    return matchesSearch && matchesStatus;
  }) || [];

  const getKycBadge = (status: string | null) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-success/10 text-success border-success/20">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-warning/10 text-warning border-warning/20">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Rejected</Badge>;
      default:
        return <Badge variant="secondary">None</Badge>;
    }
  };

  // Render function instead of inline component to prevent unmount/remount
  const renderUserCard = (user: AdminUser) => (
    <div key={user.id} className="p-4 rounded-xl bg-card border border-border/50 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-sm font-medium text-primary">
              {user.full_name?.charAt(0) || user.email?.charAt(0) || '?'}
            </span>
          </div>
          <div>
            <p className="font-medium text-foreground">{user.full_name || 'Unknown'}</p>
            <p className="text-sm text-muted-foreground truncate max-w-[180px]">{user.email}</p>
          </div>
        </div>
        {user.is_blocked ? (
          <Badge variant="destructive" className="gap-1">
            <Ban className="w-3 h-3" />
            Blocked
          </Badge>
        ) : (
          <Badge className="bg-success/10 text-success border-success/20 gap-1">
            <UserCheck className="w-3 h-3" />
            Active
          </Badge>
        )}
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="p-2 rounded-lg bg-secondary/30">
          <p className="text-muted-foreground text-xs">Demo Balance</p>
          <p className="font-mono font-medium text-foreground">${(user.wallet?.demo_balance || 0).toLocaleString()}</p>
        </div>
        <div className="p-2 rounded-lg bg-secondary/30">
          <p className="text-muted-foreground text-xs">Real Balance</p>
          <p className="font-mono font-medium text-success">${(user.wallet?.real_balance || 0).toLocaleString()}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getKycBadge(user.kyc_status)}
          <span className="text-xs text-muted-foreground">
            {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedUser(user)}
          className="gap-1"
        >
          <Eye className="w-4 h-4" />
          View
        </Button>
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
            <h1 className="text-xl font-bold admin-gradient-text">User Management</h1>
          </div>
          <div className="text-sm text-admin-muted-foreground">
            {users?.length || 0} total users
          </div>
        </header>

        {/* Mobile Header Info */}
        <div className="lg:hidden px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold text-foreground">User Management</h1>
          </div>
          <p className="text-sm text-muted-foreground">{users?.length || 0} total users</p>
        </div>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          {/* Filters */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/50 border-border/50"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(['all', 'active', 'blocked'] as const).map((status) => (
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
                  <Skeleton className="h-16 w-full mb-3" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ))
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No users found
              </div>
            ) : (
              filteredUsers.map((user) => (
                <UserCard key={user.id} user={user} />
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
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Demo Balance</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Real Balance</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">KYC</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">Joined</th>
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
                        <td className="p-4"><Skeleton className="h-6 w-16" /></td>
                        <td className="p-4"><Skeleton className="h-6 w-24" /></td>
                        <td className="p-4"><Skeleton className="h-8 w-16" /></td>
                      </tr>
                    ))
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-muted-foreground">
                        No users found
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className="border-b border-border/50 hover:bg-secondary/30">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">
                                {user.full_name?.charAt(0) || user.email?.charAt(0) || '?'}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{user.full_name || 'Unknown'}</p>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-foreground">
                            ${(user.wallet?.demo_balance || 0).toLocaleString()}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-success">
                            ${(user.wallet?.real_balance || 0).toLocaleString()}
                          </span>
                        </td>
                        <td className="p-4">
                          {getKycBadge(user.kyc_status)}
                        </td>
                        <td className="p-4">
                          {user.is_blocked ? (
                            <Badge variant="destructive" className="gap-1">
                              <Ban className="w-3 h-3" />
                              Blocked
                            </Badge>
                          ) : (
                            <Badge className="bg-success/10 text-success border-success/20 gap-1">
                              <UserCheck className="w-3 h-3" />
                              Active
                            </Badge>
                          )}
                        </td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="p-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedUser(user)}
                            className="gap-2"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </Button>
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

      <EnhancedUserDetailsDialog 
        user={selectedUser} 
        onClose={() => setSelectedUser(null)} 
      />
    </div>
  );
};

export default AdminUsers;
