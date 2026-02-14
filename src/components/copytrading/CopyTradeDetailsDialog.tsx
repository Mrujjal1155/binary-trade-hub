import React, { useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  TrendingUp, TrendingDown, BarChart3, Activity, 
  PieChart, Calendar, ArrowUpRight, ArrowDownRight, 
  Minus, CheckCircle2, Target, Shield
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, ReferenceLine, Tooltip } from 'recharts';
import { generateCopyTradeDetails, CopyTradeDetails } from '@/utils/copyTradeDetailsGenerator';
import { useIsMobile } from '@/hooks/use-mobile';

interface CopyTradeDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  investment: {
    id: string;
    amount: number;
    profit: number | null;
    profit_percentage: number | null;
    started_at: string;
    ends_at: string;
    plan?: {
      trader_name: string;
      duration_seconds: number;
    };
  } | null;
}

const CopyTradeDetailsDialog: React.FC<CopyTradeDetailsDialogProps> = ({
  open,
  onOpenChange,
  investment,
}) => {
  const isMobile = useIsMobile();
  
  const details = useMemo(() => {
    if (!investment || !investment.plan) return null;
    
    return generateCopyTradeDetails(
      investment.id,
      investment.plan.trader_name,
      investment.amount,
      investment.plan.duration_seconds,
      investment.profit || 0,
      investment.profit_percentage || 0
    );
  }, [investment]);

  if (!details || !investment) return null;

  const isProfit = details.totalProfit >= 0;

  const content = (
    <div className="space-y-3 sm:space-y-4">
      {/* Trade Summary */}
      <Card className="border-border/50">
        <CardHeader className="py-2.5 sm:py-3 px-3 sm:px-4">
          <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
            Trade Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-0">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <SummaryItem label="Trader" value={details.traderName} />
            <SummaryItem label="Copy Trade Amount" value={`$${details.investmentAmount.toFixed(2)}`} />
            <SummaryItem label="Duration" value={details.copyDuration} />
            <SummaryItem 
              label="Balance After Copy Execution" 
              value={`$${(details.investmentAmount + details.totalProfit).toFixed(2)}`} 
            />
          </div>
          
          {/* Big Profit Display */}
          <div className={`mt-3 sm:mt-4 p-3 sm:p-4 rounded-lg text-center ${isProfit ? 'bg-success/10' : 'bg-destructive/10'}`}>
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">Total Profit</p>
            <p className={`text-2xl sm:text-3xl font-bold ${isProfit ? 'text-success' : 'text-destructive'}`}>
              {isProfit ? '+' : ''}{details.totalProfit.toFixed(2)}
              <span className="text-sm sm:text-lg ml-1">USD</span>
            </p>
            <p className={`text-xs sm:text-sm ${isProfit ? 'text-success/80' : 'text-destructive/80'}`}>
              {isProfit ? '+' : ''}{details.profitPercentage.toFixed(2)}%
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Trading Activity */}
      <Card className="border-border/50">
        <CardHeader className="py-2.5 sm:py-3 px-3 sm:px-4">
          <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
            Trading Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-0">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <StatCard 
              label="Trades" 
              value={details.totalTrades.toString()} 
              icon={<Target className="w-3 h-3 sm:w-4 sm:h-4" />}
            />
            <StatCard 
              label="Win Rate" 
              value={`${details.winRate}%`} 
              icon={<PieChart className="w-3 h-3 sm:w-4 sm:h-4" />}
              highlight={details.winRate > 50}
            />
            <StatCard 
              label="Wins" 
              value={details.winningTrades.toString()} 
              icon={<ArrowUpRight className="w-3 h-3 sm:w-4 sm:h-4 text-success" />}
              valueClass="text-success"
            />
            <StatCard 
              label="Losses" 
              value={details.losingTrades.toString()} 
              icon={<ArrowDownRight className="w-3 h-3 sm:w-4 sm:h-4 text-destructive" />}
              valueClass="text-destructive"
            />
          </div>
        </CardContent>
      </Card>

      {/* Profit Metrics */}
      <Card className="border-border/50">
        <CardHeader className="py-2.5 sm:py-3 px-3 sm:px-4">
          <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
            Profit Metrics
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-0">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <MetricItem 
              label="Avg Win" 
              value={`+${details.averageWinPercent}%`} 
              color="text-success"
            />
            <MetricItem 
              label="Avg Loss" 
              value={`-${details.averageLossPercent}%`} 
              color="text-destructive"
            />
            <MetricItem 
              label="Max DD" 
              value={`-${details.maxDrawdownPercent}%`} 
              color="text-amber-500"
            />
            <MetricItem 
              label="Sharpe" 
              value={details.sharpeRatio.toFixed(2)} 
              color={details.sharpeRatio > 1 ? 'text-success' : 'text-muted-foreground'}
            />
          </div>
        </CardContent>
      </Card>

      {/* Performance Graph */}
      <Card className="border-border/50">
        <CardHeader className="py-2.5 sm:py-3 px-3 sm:px-4">
          <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-2">
            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
            Performance Chart
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-0">
          <div className="h-32 sm:h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart 
                data={details.graphData} 
                margin={{ top: 5, right: 5, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="performanceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop 
                      offset="0%" 
                      stopColor={isProfit ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                      stopOpacity={0.3} 
                    />
                    <stop 
                      offset="100%" 
                      stopColor={isProfit ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} 
                      stopOpacity={0} 
                    />
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="time" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
                  interval="preserveStartEnd"
                />
                <YAxis hide domain={['dataMin - 5', 'dataMax + 5']} />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const value = payload[0].value as number;
                      return (
                        <div className="bg-popover border border-border rounded-md px-2 py-1 text-xs">
                          <p className="font-medium">${value.toFixed(2)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine 
                  y={details.investmentAmount} 
                  stroke="hsl(var(--muted-foreground))" 
                  strokeDasharray="3 3" 
                  strokeOpacity={0.5}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={isProfit ? 'hsl(var(--success))' : 'hsl(var(--destructive))'}
                  strokeWidth={2}
                  fill="url(#performanceGradient)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-[10px] sm:text-xs text-muted-foreground mt-2">
            <span>Start: ${details.investmentAmount.toFixed(2)}</span>
            <span>End: ${(details.investmentAmount + details.totalProfit).toFixed(2)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Daily Performance */}
      <Card className="border-border/50">
        <CardHeader className="py-2.5 sm:py-3 px-3 sm:px-4">
          <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
            Daily Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4 pt-0">
          <div className="space-y-1 max-h-36 sm:max-h-48 overflow-y-auto">
            {details.dailyPerformance.map((day) => (
              <div 
                key={day.day}
                className="flex items-center justify-between py-1.5 sm:py-2 px-2 sm:px-3 rounded-md bg-muted/30"
              >
                <div className="flex items-center gap-2">
                  <DayIcon type={day.type} />
                  <span className="text-xs sm:text-sm">{day.label}</span>
                </div>
                <div className="text-right">
                  <p className={`text-xs sm:text-sm font-medium ${
                    day.type === 'profit' ? 'text-success' : 
                    day.type === 'loss' ? 'text-destructive' : 'text-muted-foreground'
                  }`}>
                    {day.pnl >= 0 ? '+' : ''}{day.pnl.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Risk Notice */}
      <div className="flex items-start gap-2 p-2.5 sm:p-3 rounded-lg bg-muted/30 text-[10px] sm:text-xs text-muted-foreground">
        <Shield className="w-3 h-3 sm:w-4 sm:h-4 mt-0.5 shrink-0" />
        <p>Past performance is not indicative of future results. Trading involves risk.</p>
      </div>
    </div>
  );

  // Mobile: Use Drawer
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader className="py-3 px-4 border-b border-border/50">
            <div className="flex items-center justify-between">
              <DrawerTitle className="text-base">Copy Trade Result</DrawerTitle>
              <Badge className={`${isProfit ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'} text-xs`}>
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Completed
              </Badge>
            </div>
          </DrawerHeader>
          <ScrollArea className="h-[calc(90vh-60px)] px-4 pb-24 pt-3">
            {content}
          </ScrollArea>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Use Dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg">Copy Trade Result</DialogTitle>
            <Badge className={`${isProfit ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Completed
            </Badge>
          </div>
        </DialogHeader>
        
        <ScrollArea className="max-h-[calc(90vh-80px)] px-4 pb-4">
          {content}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

// Helper Components
const SummaryItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[10px] sm:text-xs text-muted-foreground">{label}</p>
    <p className="text-xs sm:text-sm font-medium truncate">{value}</p>
  </div>
);

const StatCard: React.FC<{ 
  label: string; 
  value: string; 
  icon: React.ReactNode;
  highlight?: boolean;
  valueClass?: string;
}> = ({ label, value, icon, highlight, valueClass }) => (
  <div className={`p-2 sm:p-3 rounded-lg border ${highlight ? 'border-primary/30 bg-primary/5' : 'border-border/50 bg-muted/20'}`}>
    <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
      {icon}
      <span className="text-[10px] sm:text-xs text-muted-foreground">{label}</span>
    </div>
    <p className={`text-base sm:text-lg font-bold ${valueClass || ''}`}>{value}</p>
  </div>
);

const MetricItem: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
  <div className="flex items-center justify-between p-1.5 sm:p-2 rounded bg-muted/30">
    <span className="text-[10px] sm:text-xs text-muted-foreground">{label}</span>
    <span className={`text-xs sm:text-sm font-semibold ${color}`}>{value}</span>
  </div>
);

const DayIcon: React.FC<{ type: 'profit' | 'loss' | 'flat' }> = ({ type }) => {
  if (type === 'profit') {
    return <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-success" />;
  }
  if (type === 'loss') {
    return <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-destructive" />;
  }
  return <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-muted-foreground" />;
};

export default CopyTradeDetailsDialog;
