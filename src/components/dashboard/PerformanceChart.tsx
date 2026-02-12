import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { useTrading } from '@/contexts/TradingContext';
import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';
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
      // Last 7 days
      const days = eachDayOfInterval({
        start: subDays(now, 6),
        end: now,
      });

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
        const pnl = profit - loss;

        return {
          date: format(day, 'EEE'),
          fullDate: format(day, 'MMM d'),
          pnl: parseFloat(pnl.toFixed(2)),
          trades: dayTrades.length,
          wins: wins.length,
          losses: losses.length,
        };
      });
    } else {
      // Last 4 weeks
      const weeks = eachWeekOfInterval({
        start: subWeeks(now, 3),
        end: now,
      }, { weekStartsOn: 1 });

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
        const pnl = profit - loss;

        return {
          date: `Week ${index + 1}`,
          fullDate: `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d')}`,
          pnl: parseFloat(pnl.toFixed(2)),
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

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background/95 border border-border rounded-lg p-3 shadow-lg">
          <p className="text-xs text-muted-foreground mb-1">{data.fullDate}</p>
          <p className={`text-sm font-bold font-mono ${data.pnl >= 0 ? 'text-success' : 'text-destructive'}`}>
            {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(2)}
          </p>
          <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
            <span>{data.trades} trades</span>
            <span className="text-success">{data.wins}W</span>
            <span className="text-destructive">{data.losses}L</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-card p-4 lg:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <h3 className="text-base lg:text-lg font-semibold text-foreground">Performance</h3>
        </div>
        
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Demo/Real Toggle */}
          <div className="flex gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg bg-secondary/50">
            <button
              onClick={() => setShowDemo(true)}
              className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] sm:text-xs font-medium transition-all ${
                showDemo ? 'bg-blue-500 text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Demo
            </button>
            <button
              onClick={() => setShowDemo(false)}
              className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] sm:text-xs font-medium transition-all ${
                !showDemo ? 'bg-orange-500 text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Real
            </button>
          </div>
          
          {/* Time Range Toggle */}
          <div className="flex gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg bg-secondary/50">
            <button
              onClick={() => setTimeRange('week')}
              className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] sm:text-xs font-medium transition-all ${
                timeRange === 'week' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              7D
            </button>
            <button
              onClick={() => setTimeRange('month')}
              className={`px-1.5 sm:px-2 py-1 rounded-md text-[10px] sm:text-xs font-medium transition-all ${
                timeRange === 'month' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              4W
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
        <div className="text-center p-2 rounded-lg bg-secondary/30">
          <p className={`text-sm sm:text-lg font-bold font-mono ${totalPnL >= 0 ? 'text-success' : 'text-destructive'}`}>
            {totalPnL >= 0 ? '+' : ''}${totalPnL.toFixed(2)}
          </p>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">Net P&L</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-secondary/30">
          <p className="text-sm sm:text-lg font-bold font-mono text-foreground">{totalTrades}</p>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">Trades</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-secondary/30">
          <p className="text-sm sm:text-lg font-bold font-mono text-primary">{winRate.toFixed(0)}%</p>
          <p className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">Win Rate</p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-48 lg:h-56">
        {totalTrades > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickLine={false}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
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
                dot={{ fill: 'hsl(var(--primary))', strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <TrendingUp className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-sm">No {showDemo ? 'demo' : 'real'} trades yet</p>
            <p className="text-xs">Start trading to see your performance</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PerformanceChart;
