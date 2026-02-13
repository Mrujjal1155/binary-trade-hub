// Chart Settings Types for Professional Trading Platform

export interface CandleColors {
  bullish: string;
  bearish: string;
}

export interface BackgroundSettings {
  imageUrl: string | null;
  opacity: number; // 1-100
}

export interface ChartBehavior {
  showGrid: boolean;
  showPriceScale: boolean;
  showTimeScale: boolean;
  smoothAnimations: boolean;
}

export interface CandleAppearance {
  spacing: number; // 1-10
  thickness: number; // 1-10
}

export type TimezoneOption = 
  | 'UTC'
  | 'LOCAL'
  | 'GMT+1' | 'GMT+2' | 'GMT+3' | 'GMT+4' | 'GMT+5' | 'GMT+5:30' | 'GMT+6' | 'GMT+7' | 'GMT+8' | 'GMT+9' | 'GMT+10' | 'GMT+11' | 'GMT+12'
  | 'GMT-1' | 'GMT-2' | 'GMT-3' | 'GMT-4' | 'GMT-5' | 'GMT-6' | 'GMT-7' | 'GMT-8' | 'GMT-9' | 'GMT-10' | 'GMT-11' | 'GMT-12';

export interface ChartSettings {
  // Candle Colors
  candleColors: CandleColors;
  
  // Background
  background: BackgroundSettings;
  
  // Timezone
  timezone: TimezoneOption;
  
  // Chart Behavior
  behavior: ChartBehavior;
  
  // Candle Appearance
  candleAppearance: CandleAppearance;
}

export const DEFAULT_CHART_SETTINGS: ChartSettings = {
  candleColors: {
    bullish: '#22c55e', // success green
    bearish: '#ef4444', // destructive red
  },
  background: {
    imageUrl: null,
    opacity: 100,
  },
  timezone: 'LOCAL',
  behavior: {
    showGrid: true,
    showPriceScale: true,
    showTimeScale: true,
    smoothAnimations: true,
  },
  candleAppearance: {
    spacing: 5,
    thickness: 5,
  },
};

// Preset color options for candles
export const BULLISH_COLOR_PRESETS = [
  '#22c55e', // Green (default)
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#ffffff', // White
  '#3b82f6', // Blue
];

export const BEARISH_COLOR_PRESETS = [
  '#ef4444', // Red (default)
  '#f97316', // Orange
  '#a855f7', // Purple
  '#000000', // Black
  '#ec4899', // Pink
];

export const TIMEZONE_OPTIONS: { value: TimezoneOption; label: string; offset: number }[] = [
  { value: 'LOCAL', label: 'Local Time', offset: new Date().getTimezoneOffset() / -60 },
  { value: 'UTC', label: '(UTC+00:00)', offset: 0 },
  { value: 'GMT-11', label: '(UTC-11:00)', offset: -11 },
  { value: 'GMT-10', label: '(UTC-10:00)', offset: -10 },
  { value: 'GMT-9', label: '(UTC-09:00)', offset: -9 },
  { value: 'GMT-8', label: '(UTC-08:00)', offset: -8 },
  { value: 'GMT-7', label: '(UTC-07:00)', offset: -7 },
  { value: 'GMT-6', label: '(UTC-06:00)', offset: -6 },
  { value: 'GMT-5', label: '(UTC-05:00)', offset: -5 },
  { value: 'GMT-4', label: '(UTC-04:00)', offset: -4 },
  { value: 'GMT-3', label: '(UTC-03:00)', offset: -3 },
  { value: 'GMT-2', label: '(UTC-02:00)', offset: -2 },
  { value: 'GMT-1', label: '(UTC-01:00)', offset: -1 },
  { value: 'GMT+1', label: '(UTC+01:00)', offset: 1 },
  { value: 'GMT+2', label: '(UTC+02:00)', offset: 2 },
  { value: 'GMT+3', label: '(UTC+03:00)', offset: 3 },
  { value: 'GMT+4', label: '(UTC+04:00)', offset: 4 },
  { value: 'GMT+5', label: '(UTC+05:00)', offset: 5 },
  { value: 'GMT+5:30', label: '(UTC+05:30)', offset: 5.5 },
  { value: 'GMT+6', label: '(UTC+06:00)', offset: 6 },
  { value: 'GMT+7', label: '(UTC+07:00)', offset: 7 },
  { value: 'GMT+8', label: '(UTC+08:00)', offset: 8 },
  { value: 'GMT+9', label: '(UTC+09:00)', offset: 9 },
  { value: 'GMT+10', label: '(UTC+10:00)', offset: 10 },
  { value: 'GMT+11', label: '(UTC+11:00)', offset: 11 },
  { value: 'GMT+12', label: '(UTC+12:00)', offset: 12 },
  { value: 'GMT-12', label: '(UTC-12:00)', offset: -12 },
];
