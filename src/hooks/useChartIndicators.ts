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
  stochastic?: { k: number[]; d: number[] };
  atr?: number[];
  cci?: number[];
  adx?: { adx: number[]; plusDI: number[]; minusDI: number[] };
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

// Stochastic Oscillator (%K and %D)
const calculateStochastic = (highs: number[], lows: number[], closes: number[], kPeriod = 14, dPeriod = 3): { k: number[]; d: number[] } => {
  const kValues: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < kPeriod - 1) {
      kValues.push(NaN);
    } else {
      const highSlice = highs.slice(i - kPeriod + 1, i + 1);
      const lowSlice = lows.slice(i - kPeriod + 1, i + 1);
      const highestHigh = Math.max(...highSlice);
      const lowestLow = Math.min(...lowSlice);
      const range = highestHigh - lowestLow;
      if (range === 0) {
        kValues.push(50);
      } else {
        kValues.push(((closes[i] - lowestLow) / range) * 100);
      }
    }
  }
  const dValues = calculateSMA(kValues.map(v => isNaN(v) ? 0 : v), dPeriod);
  // Fix: NaN where K is NaN
  for (let i = 0; i < kValues.length; i++) {
    if (isNaN(kValues[i])) dValues[i] = NaN;
  }
  return { k: kValues, d: dValues };
};

// Average True Range (ATR)
const calculateATR = (highs: number[], lows: number[], closes: number[], period = 14): number[] => {
  const trueRanges: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      trueRanges.push(highs[i] - lows[i]);
    } else {
      const tr = Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      );
      trueRanges.push(tr);
    }
  }
  const result: number[] = [];
  for (let i = 0; i < trueRanges.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else if (i === period - 1) {
      result.push(trueRanges.slice(0, period).reduce((a, b) => a + b, 0) / period);
    } else {
      result.push((result[i - 1] * (period - 1) + trueRanges[i]) / period);
    }
  }
  return result;
};

// Commodity Channel Index (CCI)
const calculateCCI = (highs: number[], lows: number[], closes: number[], period = 20): number[] => {
  const typicalPrices = closes.map((c, i) => (highs[i] + lows[i] + c) / 3);
  const result: number[] = [];
  for (let i = 0; i < typicalPrices.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
    } else {
      const slice = typicalPrices.slice(i - period + 1, i + 1);
      const mean = slice.reduce((a, b) => a + b, 0) / period;
      const meanDev = slice.reduce((sum, val) => sum + Math.abs(val - mean), 0) / period;
      if (meanDev === 0) {
        result.push(0);
      } else {
        result.push((typicalPrices[i] - mean) / (0.015 * meanDev));
      }
    }
  }
  return result;
};

// Average Directional Index (ADX) with +DI and -DI
const calculateADX = (highs: number[], lows: number[], closes: number[], period = 14): { adx: number[]; plusDI: number[]; minusDI: number[] } => {
  const trueRanges: number[] = [];
  const plusDM: number[] = [];
  const minusDM: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      trueRanges.push(highs[i] - lows[i]);
      plusDM.push(0);
      minusDM.push(0);
    } else {
      trueRanges.push(Math.max(
        highs[i] - lows[i],
        Math.abs(highs[i] - closes[i - 1]),
        Math.abs(lows[i] - closes[i - 1])
      ));
      const upMove = highs[i] - highs[i - 1];
      const downMove = lows[i - 1] - lows[i];
      plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
      minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    }
  }

  // Smoothed TR, +DM, -DM using Wilder's smoothing
  const smoothed = (arr: number[]): number[] => {
    const res: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      if (i < period - 1) {
        res.push(NaN);
      } else if (i === period - 1) {
        res.push(arr.slice(0, period).reduce((a, b) => a + b, 0));
      } else {
        res.push(res[i - 1] - res[i - 1] / period + arr[i]);
      }
    }
    return res;
  };

  const smoothTR = smoothed(trueRanges);
  const smoothPlusDM = smoothed(plusDM);
  const smoothMinusDM = smoothed(minusDM);

  const plusDIArr: number[] = [];
  const minusDIArr: number[] = [];
  const dx: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (isNaN(smoothTR[i]) || smoothTR[i] === 0) {
      plusDIArr.push(NaN);
      minusDIArr.push(NaN);
      dx.push(NaN);
    } else {
      const pdi = (smoothPlusDM[i] / smoothTR[i]) * 100;
      const mdi = (smoothMinusDM[i] / smoothTR[i]) * 100;
      plusDIArr.push(pdi);
      minusDIArr.push(mdi);
      const diSum = pdi + mdi;
      dx.push(diSum === 0 ? 0 : (Math.abs(pdi - mdi) / diSum) * 100);
    }
  }

  // ADX = smoothed DX
  const adxArr: number[] = [];
  let adxStartIdx = -1;
  for (let i = 0; i < dx.length; i++) {
    if (isNaN(dx[i])) {
      adxArr.push(NaN);
    } else if (adxStartIdx === -1) {
      adxStartIdx = i;
      adxArr.push(NaN);
    } else if (i - adxStartIdx < period) {
      adxArr.push(NaN);
    } else if (i - adxStartIdx === period) {
      // First ADX = average of first `period` valid DX values
      const validDx = dx.slice(adxStartIdx, adxStartIdx + period).filter(v => !isNaN(v));
      adxArr.push(validDx.reduce((a, b) => a + b, 0) / validDx.length);
    } else {
      adxArr.push((adxArr[i - 1] * (period - 1) + dx[i]) / period);
    }
  }

  return { adx: adxArr, plusDI: plusDIArr, minusDI: minusDIArr };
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

    if (enabledIndicators.includes('stochastic')) {
      result.stochastic = calculateStochastic(highPrices, lowPrices, closePrices, 14, 3);
    }

    if (enabledIndicators.includes('atr')) {
      result.atr = calculateATR(highPrices, lowPrices, closePrices, 14);
    }

    if (enabledIndicators.includes('cci')) {
      result.cci = calculateCCI(highPrices, lowPrices, closePrices, 20);
    }

    if (enabledIndicators.includes('adx')) {
      result.adx = calculateADX(highPrices, lowPrices, closePrices, 14);
    }
    
    return result;
  }, [candles, enabledIndicators]);
};

export default useChartIndicators;
