import React, { useState, useEffect, useRef } from 'react';
import { Wallet, TrendingUp, BarChart3, Clock, ArrowUpRight, ArrowDownRight, Eye } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

// Animated counter hook
const useAnimatedValue = (target: number, duration = 800) => {
  const [value, setValue] = useState(0);
  const startRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    startRef.current = value;
    startTimeRef.current = performance.now();
    
    const animate = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setValue(startRef.current + (target - startRef.current) * eased);
      if (progress < 1) requestAnimationFrame(animate);
    };
    
    requestAnimationFrame(animate);
  }, [target, duration]);

  return value;
};

const StatsCards: React.FC = () => {
  const { wallet, isLoading } = useAuth();
  const { trades, getOpenTrades, getClosedTrades } = useTrading();
  const { isDemo } = useDemoMode();

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-32 rounded-full" />
        <div className="grid grid-cols-2 gap-3 lg:gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/30 bg-card/50 p-4">
              <Skeleton className="w-9 h-9 rounded-xl mb-3" />
              <Skeleton className="h-6 w-24 mb-1" />
              <Skeleton className="h-3 w-16 mb-2" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const closedTrades = getClosedTrades();
  const wonTrades = closedTrades.filter(t => t.status === 'won');
  const winRate = closedTrades.length > 0 ? (wonTrades.length / closedTrades.length) * 100 : 0;
  const totalProfit = closedTrades.reduce((acc, t) => acc + (t.profit || (t.status === 'lost' ? -t.amount : 0)), 0);
  const balance = isDemo ? (wallet?.demo_balance || 0) : (wallet?.real_balance || 0);
  const openTradesCount = getOpenTrades().length;

  return (
    <div className="space-y-3">
      {isDemo && (
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/15 border border-blue-500/30">
            <Eye className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">Demo Mode</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        {/* Balance Card - Hero with gradient border */}
        <AnimatedStatCard
          icon={Wallet}
          label={isDemo ? 'Demo Balance' : 'Real Balance'}
          value={balance}
          format="currency"
          change={isDemo ? 'Practice mode' : 'Live trading'}
          changeType="neutral"
          iconBg="bg-blue-500/15"
          iconColor="text-blue-400"
          isHero
        />

        {/* Profit Card */}
        <AnimatedStatCard
          icon={TrendingUp}
          label="Total Profit"
          value={totalProfit}
          format="profit"
          change={`${wonTrades.length} winning trades`}
          changeType={totalProfit >= 0 ? 'positive' : 'negative'}
          iconBg={totalProfit >= 0 ? 'bg-emerald-500/15' : 'bg-red-500/15'}
          iconColor={totalProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}
        />

        {/* Win Rate Card with progress bar */}
        <AnimatedStatCard
          icon={BarChart3}
          label="Win Rate"
          value={winRate}
          format="percentage"
          change={`${closedTrades.length} total trades`}
          changeType={winRate >= 50 ? 'positive' : 'neutral'}
          iconBg="bg-amber-500/15"
          iconColor="text-amber-400"
          showProgress
          progressValue={winRate}
        />

        {/* Open Trades */}
        <AnimatedStatCard
          icon={Clock}
          label="Open Trades"
          value={openTradesCount}
          format="number"
          change="Active positions"
          changeType="neutral"
          iconBg="bg-violet-500/15"
          iconColor="text-violet-400"
        />
      </div>
    </div>
  );
};

interface AnimatedStatCardProps {
  icon: React.FC<{ className?: string }>;
  label: string;
  value: number;
  format: 'currency' | 'profit' | 'percentage' | 'number';
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
  iconBg: string;
  iconColor: string;
  isHero?: boolean;
  showProgress?: boolean;
  progressValue?: number;
}

const AnimatedStatCard: React.FC<AnimatedStatCardProps> = ({
  icon: Icon,
  label,
  value,
  format,
  change,
  changeType,
  iconBg,
  iconColor,
  isHero,
  showProgress,
  progressValue = 0,
}) => {
  const animatedValue = useAnimatedValue(value);

  const formatValue = (v: number) => {
    switch (format) {
      case 'currency':
        return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      case 'profit':
        return `${v >= 0 ? '+' : ''}$${Math.abs(v).toFixed(2)}`;
      case 'percentage':
        return `${v.toFixed(1)}%`;
      case 'number':
        return Math.round(v).toString();
    }
  };

  const glowColor = changeType === 'positive' ? 'hover:shadow-emerald-500/8' : changeType === 'negative' ? 'hover:shadow-red-500/8' : 'hover:shadow-primary/8';

  return (
    <div
      className={`group relative rounded-2xl border bg-card/50 backdrop-blur-sm p-3.5 lg:p-5 transition-all duration-300 hover:translate-y-[-2px] hover:shadow-lg ${glowColor} ${
        isHero
          ? 'border-primary/30 shadow-[0_0_20px_-6px_hsl(var(--primary)/0.15)]'
          : 'border-border/30 hover:border-border/60'
      }`}
    >
      {/* Hero gradient shimmer */}
      {isHero && (
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-primary/3 pointer-events-none" />
      )}

      <div className="relative">
        <div className="flex items-center justify-between mb-2.5 lg:mb-3">
          <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl ${iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-110`}>
            <Icon className={`w-4 h-4 lg:w-5 lg:h-5 ${iconColor}`} />
          </div>
          {changeType === 'positive' && (
            <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          )}
          {changeType === 'negative' && (
            <div className="w-6 h-6 rounded-full bg-red-500/10 flex items-center justify-center">
              <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
            </div>
          )}
        </div>

        <p className="text-[15px] lg:text-2xl font-bold text-foreground font-mono tracking-tight leading-tight">
          {formatValue(animatedValue)}
        </p>
        <p className="text-[10px] lg:text-xs text-muted-foreground mt-0.5 font-medium">{label}</p>

        {showProgress && (
          <div className="mt-2">
            <Progress value={progressValue} className="h-1.5 bg-secondary/50" />
          </div>
        )}

        <p className={`text-[9px] lg:text-[11px] mt-1.5 ${
          changeType === 'positive' ? 'text-emerald-400' : 
          changeType === 'negative' ? 'text-red-400' : 'text-muted-foreground/70'
        }`}>
          {change}
        </p>
      </div>
    </div>
  );
};

export default StatsCards;
