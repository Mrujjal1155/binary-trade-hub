/**
 * Fake-proof Statistics Generator for Copy Trading Plans
 * 
 * This utility generates realistic, consistent trading statistics
 * based on admin-controlled inputs (duration, profit range, risk level).
 * 
 * All generated stats are mathematically correlated to ensure consistency.
 */

export interface StatsGeneratorInput {
  duration_seconds: number;
  profit_type: 'fixed' | 'random';
  fixed_profit_percentage: number;
  random_profit_min: number;
  random_profit_max: number;
  risk_level: 'low' | 'medium' | 'high';
  allow_loss: boolean;
  loss_percentage_max: number;
  seed?: string; // Optional seed for consistent regeneration
}

export interface GeneratedStats {
  pnl_7d: number;
  roi_percentage: number;
  mdd_percentage: number;
  sharpe_ratio: number;
  aum: number;
  followers_count: number;
  performance_data: PerformanceDataPoint[];
}

export interface PerformanceDataPoint {
  day: number;
  value: number;
  type: 'profit' | 'loss' | 'flat';
}

// Risk level parameters for realistic stat generation
const RISK_PARAMS = {
  low: {
    volatility: 0.3,
    mddMultiplier: 0.4,
    sharpeBase: 1.6,
    sharpeVariance: 0.3,
    profitDayRatio: 0.65,
    flatDayRatio: 0.15,
  },
  medium: {
    volatility: 0.5,
    mddMultiplier: 0.6,
    sharpeBase: 1.2,
    sharpeVariance: 0.4,
    profitDayRatio: 0.55,
    flatDayRatio: 0.1,
  },
  high: {
    volatility: 0.8,
    mddMultiplier: 0.85,
    sharpeBase: 0.9,
    sharpeVariance: 0.35,
    profitDayRatio: 0.45,
    flatDayRatio: 0.08,
  },
};

// Seeded random number generator for consistency
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

// Generate a hash from string for seeding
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
 * Calculate the average profit percentage based on profit settings
 */
function getAverageProfitPercent(input: StatsGeneratorInput): number {
  if (input.profit_type === 'fixed') {
    return input.fixed_profit_percentage;
  }
  return (input.random_profit_min + input.random_profit_max) / 2;
}

/**
 * Calculate duration factor (longer durations = potentially higher returns)
 */
function getDurationFactor(seconds: number): number {
  if (seconds < 300) return 0.8;      // Less than 5 min
  if (seconds < 3600) return 1.0;     // Less than 1 hour
  if (seconds < 86400) return 1.2;    // Less than 1 day
  if (seconds < 604800) return 1.5;   // Less than 7 days
  return 1.8;                          // 7+ days
}

/**
 * Generate correlated trading statistics
 */
export function generateTradingStats(input: StatsGeneratorInput): GeneratedStats {
  const seed = input.seed ? stringToSeed(input.seed) : Date.now();
  const riskParams = RISK_PARAMS[input.risk_level];
  const avgProfit = getAverageProfitPercent(input);
  const durationFactor = getDurationFactor(input.duration_seconds);
  
  // Calculate base ROI with some variance
  const roiVariance = seededRandom(seed + 1) * 0.3 - 0.15; // ±15% variance
  let baseRoi = avgProfit * durationFactor * (1 + roiVariance);
  
  // Adjust for loss possibility
  if (input.allow_loss) {
    const lossImpact = input.loss_percentage_max * riskParams.mddMultiplier * 0.3;
    baseRoi -= lossImpact * seededRandom(seed + 2);
  }
  
  // Clamp ROI to realistic range
  const roi_percentage = Math.round(Math.max(-20, Math.min(150, baseRoi)) * 10) / 10;
  
  // Calculate 7D PnL (shorter term, more volatile)
  const pnl7dBase = roi_percentage / 4.3; // Approximate weekly from total
  const pnl7dVariance = (seededRandom(seed + 3) - 0.5) * riskParams.volatility * 10;
  const pnl_7d = Math.round((pnl7dBase + pnl7dVariance) * 10) / 10;
  
  // Calculate MDD (Maximum Drawdown) based on risk and volatility
  const mddBase = Math.abs(avgProfit) * riskParams.mddMultiplier;
  const mddVariance = seededRandom(seed + 4) * 5;
  const mdd_percentage = Math.round(Math.max(2, Math.min(35, mddBase + mddVariance)) * 10) / 10;
  
  // Calculate Sharpe Ratio (0.8 - 2.0 range as per requirements)
  const sharpeVariance = (seededRandom(seed + 5) - 0.5) * riskParams.sharpeVariance * 2;
  let sharpe_ratio = riskParams.sharpeBase + sharpeVariance;
  
  // Adjust Sharpe based on ROI/MDD ratio (reward-to-risk)
  const rewardRiskRatio = roi_percentage / mdd_percentage;
  if (rewardRiskRatio > 2) sharpe_ratio += 0.2;
  else if (rewardRiskRatio < 1) sharpe_ratio -= 0.2;
  
  sharpe_ratio = Math.round(Math.max(0.8, Math.min(2.0, sharpe_ratio)) * 100) / 100;
  
  // Generate AUM (Assets Under Management)
  const aumBase = 10000 + seededRandom(seed + 6) * 990000;
  const aumMultiplier = roi_percentage > 30 ? 2 : roi_percentage > 15 ? 1.5 : 1;
  const aum = Math.round(aumBase * aumMultiplier);
  
  // Generate followers count (correlated with ROI and AUM)
  const followersBase = 50 + seededRandom(seed + 7) * 4950;
  const followersMultiplier = (roi_percentage > 30 ? 1.8 : 1) * (aum > 500000 ? 1.5 : 1);
  const followers_count = Math.round(followersBase * followersMultiplier);
  
  // Generate 30-day performance data
  const performance_data = generatePerformanceData(input, roi_percentage, mdd_percentage, seed);
  
  return {
    pnl_7d,
    roi_percentage,
    mdd_percentage,
    sharpe_ratio,
    aum,
    followers_count,
    performance_data,
  };
}

/**
 * Generate realistic 30-day performance chart data
 * Includes profit days, loss days, and flat days with proper zig-zag patterns
 */
function generatePerformanceData(
  input: StatsGeneratorInput,
  roi: number,
  mdd: number,
  seed: number
): PerformanceDataPoint[] {
  const riskParams = RISK_PARAMS[input.risk_level];
  const data: PerformanceDataPoint[] = [];
  
  // Starting value
  let currentValue = 100;
  const targetValue = 100 + roi; // End point based on ROI
  const dailyTarget = (targetValue - 100) / 30;
  
  // Track maximum drawdown for realistic chart
  let maxValue = currentValue;
  let currentDrawdown = 0;
  
  for (let day = 0; day < 30; day++) {
    const random = seededRandom(seed + day * 13 + 100);
    
    // Determine day type based on risk parameters
    let dayType: 'profit' | 'loss' | 'flat';
    if (random < riskParams.profitDayRatio) {
      dayType = 'profit';
    } else if (random < riskParams.profitDayRatio + riskParams.flatDayRatio) {
      dayType = 'flat';
    } else {
      dayType = 'loss';
    }
    
    // Calculate daily change
    let dailyChange = 0;
    const volatilityFactor = 1 + (seededRandom(seed + day * 17) - 0.5) * riskParams.volatility;
    
    switch (dayType) {
      case 'profit':
        dailyChange = Math.abs(dailyTarget) * volatilityFactor * (1 + seededRandom(seed + day * 19) * 0.5);
        if (roi < 0) dailyChange *= 0.3; // Reduce profit days for negative ROI
        break;
      case 'loss':
        dailyChange = -Math.abs(dailyTarget) * volatilityFactor * (0.5 + seededRandom(seed + day * 23) * 0.8);
        // Ensure we don't exceed max drawdown
        if (maxValue - (currentValue + dailyChange) > mdd) {
          dailyChange = -(maxValue - currentValue - mdd * 0.7);
        }
        break;
      case 'flat':
        dailyChange = (seededRandom(seed + day * 29) - 0.5) * 0.5;
        break;
    }
    
    currentValue += dailyChange;
    currentValue = Math.max(50, currentValue); // Floor at 50
    
    // Update max value and drawdown tracking
    if (currentValue > maxValue) {
      maxValue = currentValue;
    }
    currentDrawdown = ((maxValue - currentValue) / maxValue) * 100;
    
    data.push({
      day,
      value: Math.round(currentValue * 100) / 100,
      type: dayType,
    });
  }
  
  // Ensure final value matches ROI direction
  if (roi > 0 && data[29].value < 100) {
    // Adjust curve to end positive
    const adjustment = (100 + roi * 0.7) - data[29].value;
    const adjustmentPerDay = adjustment / 30;
    data.forEach((d, i) => {
      d.value += adjustmentPerDay * i;
    });
  } else if (roi < 0 && data[29].value > 100) {
    // Adjust curve to end negative
    const adjustment = data[29].value - (100 + roi * 0.7);
    const adjustmentPerDay = adjustment / 30;
    data.forEach((d, i) => {
      d.value -= adjustmentPerDay * i;
    });
  }
  
  return data;
}

/**
 * Format large numbers with K/M suffix
 */
export function formatCompactNumber(num: number): string {
  if (num >= 1000000) {
    return `$${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `$${(num / 1000).toFixed(0)}K`;
  }
  return `$${num}`;
}
