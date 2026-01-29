/**
 * Generates realistic, consistent trading statistics for Copy Trade details
 * All data is mathematically correlated to ensure believability
 */

export interface CopyTradeDetails {
  // Trade Summary
  traderName: string;
  investmentAmount: number;
  copyDuration: string;
  totalProfit: number;
  profitPercentage: number;
  status: 'completed';
  
  // Trading Activity
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  
  // Profit Metrics
  averageWinPercent: number;
  averageLossPercent: number;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  
  // Daily Performance
  dailyPerformance: DailyPerformanceEntry[];
  
  // Performance Graph Data
  graphData: { time: string; value: number; type: 'profit' | 'loss' | 'flat' }[];
}

export interface DailyPerformanceEntry {
  day: number;
  label: string;
  pnl: number;
  pnlPercent: number;
  type: 'profit' | 'loss' | 'flat';
}

// Seeded random for consistency
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

/**
 * Generate realistic copy trade details based on investment data
 */
export function generateCopyTradeDetails(
  investmentId: string,
  traderName: string,
  investmentAmount: number,
  durationSeconds: number,
  finalProfit: number,
  profitPercentage: number
): CopyTradeDetails {
  const seed = stringToSeed(investmentId);
  const isProfit = finalProfit >= 0;
  
  // Determine number of trading days based on duration
  let tradingDays: number;
  if (durationSeconds < 300) tradingDays = 1;
  else if (durationSeconds < 3600) tradingDays = Math.max(1, Math.floor(durationSeconds / 300));
  else if (durationSeconds < 86400) tradingDays = Math.max(3, Math.floor(durationSeconds / 3600));
  else tradingDays = Math.min(30, Math.max(7, Math.floor(durationSeconds / 86400)));
  
  // Trading Activity - trades per day varies
  const tradesPerDay = 3 + Math.floor(seededRandom(seed + 1) * 8); // 3-10 trades per day
  const totalTrades = tradingDays * tradesPerDay;
  
  // Win rate based on final profit - profitable strategies have ~55-68% win rate
  // Losing strategies have ~40-50% win rate
  let winRate: number;
  if (isProfit) {
    winRate = 0.52 + seededRandom(seed + 2) * 0.16; // 52-68%
    // Higher profit = slightly higher win rate
    if (profitPercentage > 10) winRate = Math.min(0.72, winRate + 0.05);
  } else {
    winRate = 0.38 + seededRandom(seed + 2) * 0.14; // 38-52%
  }
  
  const winningTrades = Math.round(totalTrades * winRate);
  const losingTrades = totalTrades - winningTrades;
  
  // Profit Metrics
  // Average win must be higher than average loss for profitable strategy
  const avgWinBase = isProfit ? 1.8 + seededRandom(seed + 3) * 1.2 : 1.2 + seededRandom(seed + 3) * 0.8;
  const avgLossBase = isProfit ? 1.0 + seededRandom(seed + 4) * 0.6 : 1.4 + seededRandom(seed + 4) * 0.8;
  
  const averageWinPercent = Math.round(avgWinBase * 100) / 100;
  const averageLossPercent = Math.round(avgLossBase * 100) / 100;
  
  // Max Drawdown - correlated with risk
  // Higher profit usually means higher drawdown risk taken
  const drawdownBase = Math.abs(profitPercentage) * (0.3 + seededRandom(seed + 5) * 0.4);
  const maxDrawdownPercent = Math.round(Math.max(2, Math.min(25, drawdownBase)) * 10) / 10;
  
  // Sharpe Ratio - risk-adjusted return
  // Good strategies: 1.0-2.5, mediocre: 0.5-1.0
  let sharpeRatio: number;
  if (isProfit && profitPercentage > 5) {
    sharpeRatio = 1.0 + seededRandom(seed + 6) * 1.5;
  } else if (isProfit) {
    sharpeRatio = 0.6 + seededRandom(seed + 6) * 0.8;
  } else {
    sharpeRatio = 0.2 + seededRandom(seed + 6) * 0.5;
  }
  sharpeRatio = Math.round(sharpeRatio * 100) / 100;
  
  // Generate Daily Performance
  const dailyPerformance = generateDailyPerformance(
    seed,
    tradingDays,
    investmentAmount,
    finalProfit,
    profitPercentage
  );
  
  // Generate Graph Data
  const graphData = generateGraphData(seed, tradingDays, finalProfit, investmentAmount);
  
  // Format duration
  const copyDuration = formatDuration(durationSeconds);
  
  return {
    traderName,
    investmentAmount,
    copyDuration,
    totalProfit: finalProfit,
    profitPercentage,
    status: 'completed',
    totalTrades,
    winningTrades,
    losingTrades,
    winRate: Math.round(winRate * 1000) / 10,
    averageWinPercent,
    averageLossPercent,
    maxDrawdownPercent,
    sharpeRatio,
    dailyPerformance,
    graphData,
  };
}

function generateDailyPerformance(
  seed: number,
  days: number,
  investmentAmount: number,
  totalProfit: number,
  totalProfitPercent: number
): DailyPerformanceEntry[] {
  const entries: DailyPerformanceEntry[] = [];
  const isPositive = totalProfit >= 0;
  
  // Distribute profit across days with variance
  // Always include some losing days to look realistic
  let remainingProfit = totalProfit;
  let profitDays = 0;
  let lossDays = 0;
  
  // Target: ~55-70% winning days for profitable strategies
  const targetWinDayRatio = isPositive ? 0.55 + seededRandom(seed + 10) * 0.15 : 0.35 + seededRandom(seed + 10) * 0.15;
  
  for (let i = 0; i < days; i++) {
    const random = seededRandom(seed + i * 17 + 100);
    const isLastDay = i === days - 1;
    
    let dayPnl: number;
    let dayType: 'profit' | 'loss' | 'flat';
    
    if (isLastDay) {
      // Last day takes remaining profit to ensure total matches
      dayPnl = remainingProfit;
    } else {
      // Determine if this is a profit or loss day
      const currentWinRatio = profitDays / Math.max(1, profitDays + lossDays);
      const shouldWin = currentWinRatio < targetWinDayRatio ? random < 0.65 : random < 0.45;
      
      const avgDailyPnl = Math.abs(totalProfit / days);
      const variance = avgDailyPnl * (0.3 + seededRandom(seed + i * 23) * 1.2);
      
      if (shouldWin) {
        dayPnl = Math.abs(variance) * (0.5 + seededRandom(seed + i * 29) * 1.5);
        profitDays++;
      } else {
        dayPnl = -Math.abs(variance) * (0.3 + seededRandom(seed + i * 31) * 1.0);
        lossDays++;
      }
      
      // Ensure we don't overshoot on early days
      if (isPositive && remainingProfit - dayPnl < -investmentAmount * 0.1) {
        dayPnl = remainingProfit * 0.3;
      }
    }
    
    remainingProfit -= dayPnl;
    
    const dayPnlPercent = (dayPnl / investmentAmount) * 100;
    
    if (Math.abs(dayPnl) < 0.01) {
      dayType = 'flat';
    } else if (dayPnl > 0) {
      dayType = 'profit';
    } else {
      dayType = 'loss';
    }
    
    entries.push({
      day: i + 1,
      label: days <= 7 ? `Day ${i + 1}` : `D${i + 1}`,
      pnl: Math.round(dayPnl * 100) / 100,
      pnlPercent: Math.round(dayPnlPercent * 100) / 100,
      type: dayType,
    });
  }
  
  return entries;
}

function generateGraphData(
  seed: number,
  days: number,
  totalProfit: number,
  investmentAmount: number
): { time: string; value: number; type: 'profit' | 'loss' | 'flat' }[] {
  const data: { time: string; value: number; type: 'profit' | 'loss' | 'flat' }[] = [];
  
  // Generate more data points for smoother chart
  const dataPoints = Math.max(days * 2, 12);
  const startValue = investmentAmount;
  const endValue = investmentAmount + totalProfit;
  
  let currentValue = startValue;
  let maxValue = startValue;
  
  for (let i = 0; i < dataPoints; i++) {
    const progress = i / (dataPoints - 1);
    const random = seededRandom(seed + i * 41 + 200);
    
    // Target value at this point (with some noise)
    const targetValue = startValue + (endValue - startValue) * progress;
    
    // Add zig-zag variation
    const variation = investmentAmount * 0.03 * (random - 0.5);
    
    // Pull towards target but allow zig-zag
    if (i === 0) {
      currentValue = startValue;
    } else if (i === dataPoints - 1) {
      currentValue = endValue;
    } else {
      const pullStrength = 0.3 + progress * 0.3;
      currentValue = currentValue + (targetValue - currentValue) * pullStrength + variation;
      
      // Ensure we don't go below 70% of initial investment
      currentValue = Math.max(startValue * 0.7, currentValue);
    }
    
    maxValue = Math.max(maxValue, currentValue);
    
    const prevValue = data.length > 0 ? data[data.length - 1].value : startValue;
    let type: 'profit' | 'loss' | 'flat';
    if (Math.abs(currentValue - prevValue) < 0.5) {
      type = 'flat';
    } else if (currentValue > prevValue) {
      type = 'profit';
    } else {
      type = 'loss';
    }
    
    data.push({
      time: `T${i + 1}`,
      value: Math.round(currentValue * 100) / 100,
      type,
    });
  }
  
  return data;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} seconds`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hours`;
  }
  const days = Math.floor(seconds / 86400);
  return `${days} day${days > 1 ? 's' : ''}`;
}
