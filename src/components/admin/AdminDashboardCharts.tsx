import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Users, BarChart3 } from 'lucide-react';

interface AdminDashboardChartsProps {
  trades: Array<{
    id: string;
    amount: number;
    status: 'open' | 'won' | 'lost' | 'refund' | null;
    created_at: string | null;
    is_demo: boolean | null;
    profit: number | null;
  }>;
  transactions: Array<{
    id: string;
    type: 'deposit' | 'withdrawal';
    amount: number;
    status: 'pending' | 'approved' | 'rejected' | null;
    created_at: string | null;
  }>;
  users: Array<{
    id: string;
    created_at: string | null;
    is_blocked: boolean | null;
  }>;
}

const COLORS = {
  primary: 'hsl(var(--admin-primary))',
  success: 'hsl(var(--success))',
  destructive: 'hsl(var(--destructive))',
  warning: 'hsl(var(--warning))',
  muted: 'hsl(var(--muted))',
};

const AdminDashboardCharts: React.FC<AdminDashboardChartsProps> = ({ trades, transactions, users }) => {
  // Prepare trade status data for pie chart
  const tradeStatusData = React.useMemo(() => {
    const won = trades.filter(t => t.status === 'won' && !t.is_demo).length;
    const lost = trades.filter(t => t.status === 'lost' && !t.is_demo).length;
    const open = trades.filter(t => t.status === 'open' && !t.is_demo).length;
    const refund = trades.filter(t => t.status === 'refund' && !t.is_demo).length;
    
    return [
      { name: 'Won', value: won, color: '#10b981' },
      { name: 'Lost', value: lost, color: '#ef4444' },
      { name: 'Open', value: open, color: '#8b5cf6' },
      { name: 'Refund', value: refund, color: '#f59e0b' },
    ].filter(d => d.value > 0);
  }, [trades]);

  // Prepare transaction data for bar chart
  const transactionData = React.useMemo(() => {
    const last7Days: { [key: string]: { deposits: number; withdrawals: number; date: string } } = {};
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().split('T')[0];
      last7Days[key] = { 
        deposits: 0, 
        withdrawals: 0, 
        date: date.toLocaleDateString('en-US', { weekday: 'short' })
      };
    }
    
    transactions.forEach(tx => {
      if (tx.status === 'approved' && tx.created_at) {
        const key = tx.created_at.split('T')[0];
        if (last7Days[key]) {
          if (tx.type === 'deposit') {
            last7Days[key].deposits += tx.amount;
          } else {
            last7Days[key].withdrawals += tx.amount;
          }
        }
      }
    });
    
    return Object.values(last7Days);
  }, [transactions]);

  // Prepare trading volume data for area chart
  const volumeData = React.useMemo(() => {
    const last7Days: { [key: string]: { volume: number; profit: number; date: string } } = {};
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().split('T')[0];
      last7Days[key] = { 
        volume: 0, 
        profit: 0,
        date: date.toLocaleDateString('en-US', { weekday: 'short' })
      };
    }
    
    trades.forEach(trade => {
      if (trade.created_at && !trade.is_demo) {
        const key = trade.created_at.split('T')[0];
        if (last7Days[key]) {
          last7Days[key].volume += trade.amount;
          last7Days[key].profit += trade.profit || 0;
        }
      }
    });
    
    return Object.values(last7Days);
  }, [trades]);

  // User registration trend
  const userTrendData = React.useMemo(() => {
    const last7Days: { [key: string]: { users: number; date: string } } = {};
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().split('T')[0];
      last7Days[key] = { 
        users: 0,
        date: date.toLocaleDateString('en-US', { weekday: 'short' })
      };
    }
    
    users.forEach(user => {
      if (user.created_at) {
        const key = user.created_at.split('T')[0];
        if (last7Days[key]) {
          last7Days[key].users += 1;
        }
      }
    });
    
    return Object.values(last7Days);
  }, [users]);

  // Calculate summary stats
  const totalVolume = trades.filter(t => !t.is_demo).reduce((sum, t) => sum + t.amount, 0);
  const totalProfit = trades.filter(t => !t.is_demo).reduce((sum, t) => sum + (t.profit || 0), 0);
  const winRate = trades.filter(t => !t.is_demo && (t.status === 'won' || t.status === 'lost')).length > 0
    ? (trades.filter(t => t.status === 'won' && !t.is_demo).length / trades.filter(t => !t.is_demo && (t.status === 'won' || t.status === 'lost')).length * 100)
    : 0;

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Summary Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <div className="admin-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-admin-primary/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-admin-primary" />
            </div>
          </div>
          <p className="text-xl lg:text-2xl font-bold text-admin-foreground">${totalVolume.toLocaleString()}</p>
          <p className="text-xs text-admin-muted-foreground">Total Volume (Real)</p>
        </div>
        
        <div className="admin-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-10 h-10 rounded-xl ${totalProfit >= 0 ? 'bg-success/10' : 'bg-destructive/10'} flex items-center justify-center`}>
              {totalProfit >= 0 ? (
                <TrendingUp className="w-5 h-5 text-success" />
              ) : (
                <TrendingDown className="w-5 h-5 text-destructive" />
              )}
            </div>
          </div>
          <p className={`text-xl lg:text-2xl font-bold ${totalProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
            {totalProfit >= 0 ? '+' : ''}${totalProfit.toLocaleString()}
          </p>
          <p className="text-xs text-admin-muted-foreground">Platform Profit</p>
        </div>
        
        <div className="admin-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-warning" />
            </div>
          </div>
          <p className="text-xl lg:text-2xl font-bold text-admin-foreground">{winRate.toFixed(1)}%</p>
          <p className="text-xs text-admin-muted-foreground">User Win Rate</p>
        </div>
        
        <div className="admin-card p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
          </div>
          <p className="text-xl lg:text-2xl font-bold text-admin-foreground">{users.length}</p>
          <p className="text-xs text-admin-muted-foreground">Total Users</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Trading Volume Chart */}
        <div className="admin-card p-4 lg:p-6">
          <h3 className="text-base lg:text-lg font-semibold text-admin-foreground mb-4">Trading Volume (7 Days)</h3>
          <div className="h-[200px] lg:h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeData}>
                <defs>
                  <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--admin-border))" />
                <XAxis dataKey="date" stroke="hsl(var(--admin-muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--admin-muted-foreground))" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--admin-card))', 
                    border: '1px solid hsl(var(--admin-border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--admin-foreground))'
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Volume']}
                />
                <Area 
                  type="monotone" 
                  dataKey="volume" 
                  stroke="#8b5cf6" 
                  fill="url(#volumeGradient)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Trade Status Pie Chart */}
        <div className="admin-card p-4 lg:p-6">
          <h3 className="text-base lg:text-lg font-semibold text-admin-foreground mb-4">Trade Outcomes (Real Only)</h3>
          <div className="h-[200px] lg:h-[250px]">
            {tradeStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tradeStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {tradeStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--admin-card))', 
                      border: '1px solid hsl(var(--admin-border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--admin-foreground))'
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-admin-muted-foreground">
                No real trades yet
              </div>
            )}
          </div>
        </div>

        {/* Deposits vs Withdrawals */}
        <div className="admin-card p-4 lg:p-6">
          <h3 className="text-base lg:text-lg font-semibold text-admin-foreground mb-4">Deposits vs Withdrawals (7 Days)</h3>
          <div className="h-[200px] lg:h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={transactionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--admin-border))" />
                <XAxis dataKey="date" stroke="hsl(var(--admin-muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--admin-muted-foreground))" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--admin-card))', 
                    border: '1px solid hsl(var(--admin-border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--admin-foreground))'
                  }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`]}
                />
                <Bar dataKey="deposits" name="Deposits" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="withdrawals" name="Withdrawals" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Registration Trend */}
        <div className="admin-card p-4 lg:p-6">
          <h3 className="text-base lg:text-lg font-semibold text-admin-foreground mb-4">New Users (7 Days)</h3>
          <div className="h-[200px] lg:h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userTrendData}>
                <defs>
                  <linearGradient id="userGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--admin-border))" />
                <XAxis dataKey="date" stroke="hsl(var(--admin-muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--admin-muted-foreground))" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--admin-card))', 
                    border: '1px solid hsl(var(--admin-border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--admin-foreground))'
                  }}
                  formatter={(value: number) => [value, 'New Users']}
                />
                <Area 
                  type="monotone" 
                  dataKey="users" 
                  stroke="#06b6d4" 
                  fill="url(#userGradient)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardCharts;
