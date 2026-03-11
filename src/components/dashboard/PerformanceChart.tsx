import React, { useState, useMemo } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { useTrading } from '@/contexts/TradingContext';
import { TrendingUp, Calendar } from 'lucide-react';
import { format, subDays, startOfDay, eachDayOfInterval, subWeeks, startOfWeek, eachWeekOfInterval } from 'date-fns';

type TimeRange = 'week' | 'month';

const PerformanceChart: React.FC = () => {
  const { trades } = useTrading();
  const [timeRange, setTimeRange] = useState<TimeRange>('week');
  const [showDemo, setShowDemo] = useState(true);

  const chartData = useMemo(() => {
    const now = new Date();
    const closedTrades = trades.filter(t => t.status !== 'open' && t.is_demo === showDemo);

    if (timeRange === 'week') {
      const days = eachDayOfInterval({ start: subDays(now, 6), end: now });
      return days.map(day => {
        const dayStart = startOfDay(day);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);
        const dayTrades = closedTrades.filter(t => {
          const tradeDate = new Date(t.created_at);
          return tradeDate >= dayStart && tradeDate <= dayEnd;
        });
        const wins = dayTrades.filter(t => t.status === 'won');
        const losses = dayTrades.filter(t => t.status === 'lost');
        const profit = wins.reduce((sum, t) => sum + (t.profit || 0), 0);
        const loss = losses.reduce((sum, t) => sum + t.amount, 0);
        return {
          date: format(day, 'EEE'),
          fullDate: format(day, 'MMM d'),
          pnl: parseFloat((profit - loss).toFixed(2)),
          trades: dayTrades.length,
          wins: wins.length,
          losses: losses.length,
        };
      });
    } else {
      const weeks = eachWeekOfInterval({ start: subWeeks(now, 3), end: now }, { weekStartsOn: 1 });
      return weeks.map((weekStart, index) => {
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        const weekTrades = closedTrades.filter(t => {
          const tradeDate = new Date(t.created_at);
          return tradeDate >= weekStart && tradeDate <= weekEnd;
        });
        const wins = weekTrades.filter(t => t.status === 'won');
        const losses = weekTrades.filter(t => t.status === 'lost');
        const profit = wins.reduce((sum, t) => sum + (t.profit || 0), 0);
        const loss = losses.reduce((sum, t) => sum + t.amount, 0);
        return {
          date: `W${index + 1}`,
          fullDate: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d')}`,
          pnl: parseFloat((profit - loss).toFixed(2)),
          trades: weekTrades.length,
          wins: wins.length,
          losses: losses.length,
        };
      });
    }
  }, [trades, timeRange, showDemo]);

  const totalPnL = chartData.reduce((sum, d) => sum + d.pnl, 0);
  const totalTrades = chartData.reduce((sum, d) => sum + d.trades, 0);
  const totalWins = chartData.reduce((sum, d) => sum + d.wins, 0);
  const winRate = totalTrades > 0 ? (totalWins / totalTrades) * 100 : 0;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card/95 backdrop-blur-sm border border-border/20 rounded-xl p-3 shadow-xl">
          <p className="text-[10px] text-muted-foreground mb-1">{data.fullDate}</p>
          <p className={`text-sm font-bold font-mono ${data.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(2)}
          </p>
          <div className="flex gap-3 mt-1 text-[10px] text-muted-foreground">
            <span>{data.trades} trades</span>
            <span className="text-emerald-400">{data.wins}W</span>
            <span className="text-red-400">{data.losses}L</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-2xl border border-border/15 bg-card/40 backdrop-blur-sm p-4 lg:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4.5 h-4.5 text-primary" />
          <h3 className="text-sm lg:text-base font-semibold text-foreground">Performance</h3>
        </div>
        
        <div className="flex items-center gap-1.5">
          <div className="flex gap-0.5 p-0.5 rounded-lg bg-background/50 border border-border/10">
            <button
              onClick={() => setShowDemo(true)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all ${
                showDemo ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20' : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              Demo
            </button>
            <button
              onClick={() => setShowDemo(false)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all ${
                !showDemo ? 'bg-orange-500/20 text-orange-400 border border-orange-500/20' : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              Real
            </button>
          </div>
          
          <div className="flex gap-0.5 p-0.5 rounded-lg bg-background/50 border border-border/10">
            <button
              onClick={() => setTimeRange('week')}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all ${
                timeRange === 'week' ? 'bg-primary/15 text-primary border border-primary/20' : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              7D
            </button>
            <button
              onClick={() => setTimeRange('month')}
              className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all ${
                timeRange === 'month' ? 'bg-primary/15 text-primary border border-primary/20' : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              4W
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="text-center p-2.5 rounded-xl bg-background/30 border border-border/10">
          <p className={`text-sm lg:text-lg font-bold font-mono ${totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}
          </p>
          <p className="text-[9px] text-muted-foreground/60 uppercase tracking-wide">Net P&L</p>
        </div>
        <div className="text-center p-2.5 rounded-xl bg-background/30 border border-border/10">
          <p className="text-sm lg:text-lg font-bold font-mono text-foreground">{totalTrades}</p>
          <p className="text-[9px] text-muted-foreground/60 uppercase tracking-wide">Trades</p>
        </div>
        <div className="text-center p-2.5 rounded-xl bg-background/30 border border-border/10">
          <p className="text-sm lg:text-lg font-bold font-mono text-primary">{winRate.toFixed(0)}%</p>
          <p className="text-[9px] text-muted-foreground/60 uppercase tracking-wide">Win Rate</p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-48 lg:h-56">
        {totalTrades > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.15} />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))', opacity: 0.2 }}
                tickLine={false}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))', opacity: 0.2 }}
                tickLine={false}
                tickFormatter={(value) => `$${value}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="pnl"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#colorPnL)"
                dot={{ fill: 'hsl(var(--primary))', strokeWidth: 0, r: 3 }}
                activeDot={{ r: 5, fill: 'hsl(var(--primary))', stroke: 'hsl(var(--primary))', strokeWidth: 2, strokeOpacity: 0.3 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <TrendingUp className="w-10 h-10 mb-2 opacity-20" />
            <p className="text-sm">No {showDemo ? 'demo' : 'real'} trades yet</p>
            <p className="text-xs text-muted-foreground/50">Start trading to see your performance</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PerformanceChart;
