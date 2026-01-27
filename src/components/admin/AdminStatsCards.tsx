import React from 'react';
import { Users, TrendingUp, BarChart3, DollarSign, Activity, Clock } from 'lucide-react';
import { adminStats } from '@/data/mockData';

const AdminStatsCards: React.FC = () => {
  const stats = [
    {
      icon: Users,
      label: 'Total Users',
      value: adminStats.totalUsers.toLocaleString(),
      change: '+12% this month',
      changeType: 'positive' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      icon: Activity,
      label: 'Active Users',
      value: adminStats.activeUsers.toLocaleString(),
      change: `${((adminStats.activeUsers / adminStats.totalUsers) * 100).toFixed(1)}% of total`,
      changeType: 'positive' as const,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      icon: BarChart3,
      label: 'Total Trades',
      value: adminStats.totalTrades.toLocaleString(),
      change: '+856 today',
      changeType: 'positive' as const,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      icon: Clock,
      label: 'Open Trades',
      value: adminStats.openTrades.toLocaleString(),
      change: 'Active positions',
      changeType: 'neutral' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      icon: DollarSign,
      label: 'Total Volume',
      value: `$${(adminStats.totalVolume / 1000000).toFixed(2)}M`,
      change: 'All time',
      changeType: 'positive' as const,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      icon: TrendingUp,
      label: 'Today Volume',
      value: `$${adminStats.todayVolume.toLocaleString()}`,
      change: '+15% vs yesterday',
      changeType: 'positive' as const,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
      {stats.map((stat, index) => (
        <div key={index} className="stat-card">
          <div className="flex items-center justify-between mb-3 lg:mb-4">
            <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
              <stat.icon className={`w-4 h-4 lg:w-5 lg:h-5 ${stat.color}`} />
            </div>
          </div>
          <p className="text-lg lg:text-2xl font-bold text-foreground mb-0.5 lg:mb-1">{stat.value}</p>
          <p className="text-xs lg:text-sm text-muted-foreground">{stat.label}</p>
          <p className={`text-[10px] lg:text-xs mt-1 lg:mt-2 ${
            stat.changeType === 'positive' ? 'text-success' : 'text-muted-foreground'
          }`}>
            {stat.change}
          </p>
        </div>
      ))}
    </div>
  );
};

export default AdminStatsCards;
