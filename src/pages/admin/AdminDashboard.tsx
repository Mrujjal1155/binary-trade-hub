import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminStatsCards from '@/components/admin/AdminStatsCards';
import { useAuth } from '@/contexts/AuthContext';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mockUsers, mockTrades } from '@/data/mockData';

const AdminDashboard: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" />;
  }

  const recentUsers = mockUsers.slice(0, 5);
  const recentTrades = mockTrades.slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <div className={`transition-all duration-300 pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-card border-b border-border items-center justify-between px-6">
          <h1 className="text-xl font-bold text-foreground">Admin Dashboard</h1>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-xs rounded-full flex items-center justify-center">
              5
            </span>
          </Button>
        </header>
        
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6">
          <AdminStatsCards />

          <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
            {/* Recent Users */}
            <div className="glass-card p-4 lg:p-6">
              <h3 className="text-base lg:text-lg font-semibold mb-4 text-foreground">Recent Users</h3>
              <div className="space-y-2 lg:space-y-3">
                {recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-medium text-primary">{user.name.charAt(0)}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${
                      user.isActive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
                    }`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Trades */}
            <div className="glass-card p-4 lg:p-6">
              <h3 className="text-base lg:text-lg font-semibold mb-4 text-foreground">Recent Trades</h3>
              <div className="space-y-2 lg:space-y-3">
                {recentTrades.map((trade) => (
                  <div key={trade.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        trade.direction === 'call' ? 'bg-success/10' : 'bg-destructive/10'
                      }`}>
                        <span className={`text-xs font-bold ${
                          trade.direction === 'call' ? 'text-success' : 'text-destructive'
                        }`}>
                          {trade.direction === 'call' ? '↑' : '↓'}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{trade.marketSymbol}</p>
                        <p className="text-xs text-muted-foreground">${trade.amount}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      trade.status === 'won' ? 'bg-success/10 text-success' :
                      trade.status === 'lost' ? 'bg-destructive/10 text-destructive' :
                      'bg-primary/10 text-primary'
                    }`}>
                      {trade.status.charAt(0).toUpperCase() + trade.status.slice(1)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
