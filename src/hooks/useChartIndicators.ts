import { useMemo } from 'react';

interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface IndicatorData {
  ma?: number[];
  ema?: number[];
  rsi?: number[];
  macd?: { macd: number[]; signal: number[]; histogram: number[] };
  bollinger?: { upper: number[]; middle: number[]; lower: number[] };
  williams?: number[];
  momentum?: number[];
}

// Simple Moving Average
const calculateSMA = (data: number[], period: number): number[] => {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / period);
    }
  }
  return result;
};

// Exponential Moving Average
const calculateEMA = (data: number[], period: number): number[] => {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);
  
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else if (i === period - 1) {
      result.push(ema);
    } else {
      ema = (data[i] - ema) * multiplier + ema;
      result.push(ema);
    }
  }
  return result;
};

// Relative Strength Index
const calculateRSI = (data: number[], period: number = 14): number[] => {
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];
  
  for (let i = 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? Math.abs(change) : 0);
  }
  
  for (let i = 0; i < data.length; i++) {
    if (i < period) {
      result.push(NaN);
    } else {
      const avgGain = gains.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(i - period, i).reduce((a, b) => a + b, 0) / period;
      
      if (avgLoss === 0) {
        result.push(100);
      } else {
        const rs = avgGain / avgLoss;
        result.push(100 - (100 / (1 + rs)));
      }
    }
  }
  return result;
};

// MACD
const calculateMACD = (data: number[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) => {
  const fastEMA = calculateEMA(data, fastPeriod);
  const slowEMA = calculateEMA(data, slowPeriod);
  
  const macdLine: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (isNaN(fastEMA[i]) || isNaN(slowEMA[i])) {
      macdLine.push(NaN);
    } else {
      macdLine.push(fastEMA[i] - slowEMA[i]);
    }
  }
  
  const signalLine = calculateEMA(macdLine.filter(v => !isNaN(v)), signalPeriod);
  const paddedSignal: number[] = Array(slowPeriod - 1).fill(NaN).concat(signalLine);
  
  const histogram: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (isNaN(macdLine[i]) || isNaN(paddedSignal[i])) {
      histogram.push(NaN);
    } else {
      histogram.push(macdLine[i] - paddedSignal[i]);
    }
  }
  
  return { macd: macdLine, signal: paddedSignal, histogram };
};

// Bollinger Bands
const calculateBollingerBands = (data: number[], period = 20, stdDev = 2) => {
  const middle = calculateSMA(data, period);
  const upper: number[] = [];
  const lower: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      upper.push(NaN);
      lower.push(NaN);
    } else {
      const slice = data.slice(i - period + 1, i + 1);
      const mean = middle[i];
      const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
      const std = Math.sqrt(variance);
      upper.push(mean + stdDev * std);
      lower.push(mean - stdDev * std);
    }
  }
  
  return { upper, middle, lower };
};

// Williams %R
const calculateWilliamsR = (highs: number[], lows: number[], closes: number[], period = 14): number[] => {
  const result: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const highSlice = highs.slice(i - period + 1, i + 1);
      const lowSlice = lows.slice(i - period + 1, i + 1);
      const highestHigh = Math.max(...highSlice);
      const lowestLow = Math.min(...lowSlice);
      const range = highestHigh - lowestLow;
      if (range === 0) {
        result.push(-50);
      } else {
        result.push(((highestHigh - closes[i]) / range) * -100);
      }
    }
  }
  return result;
};

// Momentum
const calculateMomentum = (data: number[], period = 10): number[] => {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period) {
      result.push(NaN);
    } else {
      result.push(data[i] - data[i - period]);
    }
  }
  return result;
};

export const useChartIndicators = (
  candles: Candle[],
  enabledIndicators: string[]
): IndicatorData => {
  return useMemo(() => {
    if (candles.length === 0) return {};
    
    const closePrices = candles.map(c => c.close);
    const highPrices = candles.map(c => c.high);
    const lowPrices = candles.map(c => c.low);
    const result: IndicatorData = {};
    
    if (enabledIndicators.includes('ma')) {
      result.ma = calculateSMA(closePrices, 20);
    }
    
    if (enabledIndicators.includes('ema')) {
      result.ema = calculateEMA(closePrices, 12);
    }
    
    if (enabledIndicators.includes('rsi')) {
      result.rsi = calculateRSI(closePrices, 14);
    }
    
    if (enabledIndicators.includes('macd')) {
      result.macd = calculateMACD(closePrices);
    }
    
    if (enabledIndicators.includes('bollinger')) {
      result.bollinger = calculateBollingerBands(closePrices);
    }
    
    if (enabledIndicators.includes('williams')) {
      result.williams = calculateWilliamsR(highPrices, lowPrices, closePrices, 14);
    }
    
    if (enabledIndicators.includes('momentum')) {
      result.momentum = calculateMomentum(closePrices, 10);
    }
    
    return result;
  }, [candles, enabledIndicators]);
};

export default useChartIndicators;
