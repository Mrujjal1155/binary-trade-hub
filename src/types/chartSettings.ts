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

// Theme presets for quick styling
export interface ChartThemePreset {
  id: string;
  name: string;
  description: string;
  bullish: string;
  bearish: string;
  icon: 'moon' | 'sun' | 'briefcase';
}

export const CHART_THEME_PRESETS: ChartThemePreset[] = [
  {
    id: 'dark',
    name: 'Dark',
    description: 'Classic dark theme with green/red',
    bullish: '#22c55e',
    bearish: '#ef4444',
    icon: 'moon',
  },
  {
    id: 'light',
    name: 'Light',
    description: 'Soft colors for light backgrounds',
    bullish: '#16a34a',
    bearish: '#dc2626',
    icon: 'sun',
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'Bloomberg-style blue/orange',
    bullish: '#3b82f6',
    bearish: '#f97316',
    icon: 'briefcase',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Cool teal and coral tones',
    bullish: '#14b8a6',
    bearish: '#f43f5e',
    icon: 'moon',
  },
  {
    id: 'neon',
    name: 'Neon',
    description: 'Vibrant cyan and magenta',
    bullish: '#06b6d4',
    bearish: '#ec4899',
    icon: 'moon',
  },
  {
    id: 'classic',
    name: 'Classic',
    description: 'Traditional trading colors',
    bullish: '#10b981',
    bearish: '#f97316',
    icon: 'briefcase',
  },
];

// Preset color options for candles
export const BULLISH_COLOR_PRESETS = [
  '#22c55e', // Green (default)
  '#10b981', // Emerald
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#8b5cf6', // Violet
];

export const BEARISH_COLOR_PRESETS = [
  '#ef4444', // Red (default)
  '#f97316', // Orange
  '#ec4899', // Pink
  '#f43f5e', // Rose
  '#a855f7', // Purple
  '#6366f1', // Indigo
];

export const TIMEZONE_OPTIONS: { value: TimezoneOption; label: string; offset: number }[] = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)', offset: 0 },
  { value: 'LOCAL', label: 'Local Device Time', offset: new Date().getTimezoneOffset() / -60 },
  { value: 'GMT-12', label: 'GMT-12 (Baker Island)', offset: -12 },
  { value: 'GMT-11', label: 'GMT-11 (American Samoa)', offset: -11 },
  { value: 'GMT-10', label: 'GMT-10 (Hawaii)', offset: -10 },
  { value: 'GMT-9', label: 'GMT-9 (Alaska)', offset: -9 },
  { value: 'GMT-8', label: 'GMT-8 (Pacific Time)', offset: -8 },
  { value: 'GMT-7', label: 'GMT-7 (Mountain Time)', offset: -7 },
  { value: 'GMT-6', label: 'GMT-6 (Central Time)', offset: -6 },
  { value: 'GMT-5', label: 'GMT-5 (Eastern Time)', offset: -5 },
  { value: 'GMT-4', label: 'GMT-4 (Atlantic Time)', offset: -4 },
  { value: 'GMT-3', label: 'GMT-3 (Brazil)', offset: -3 },
  { value: 'GMT-2', label: 'GMT-2 (Mid-Atlantic)', offset: -2 },
  { value: 'GMT-1', label: 'GMT-1 (Azores)', offset: -1 },
  { value: 'GMT+1', label: 'GMT+1 (Central Europe)', offset: 1 },
  { value: 'GMT+2', label: 'GMT+2 (Eastern Europe)', offset: 2 },
  { value: 'GMT+3', label: 'GMT+3 (Moscow)', offset: 3 },
  { value: 'GMT+4', label: 'GMT+4 (Dubai)', offset: 4 },
  { value: 'GMT+5', label: 'GMT+5 (Pakistan)', offset: 5 },
  { value: 'GMT+5:30', label: 'GMT+5:30 (India)', offset: 5.5 },
  { value: 'GMT+6', label: 'GMT+6 (Bangladesh)', offset: 6 },
  { value: 'GMT+7', label: 'GMT+7 (Thailand)', offset: 7 },
  { value: 'GMT+8', label: 'GMT+8 (Singapore/China)', offset: 8 },
  { value: 'GMT+9', label: 'GMT+9 (Japan/Korea)', offset: 9 },
  { value: 'GMT+10', label: 'GMT+10 (Sydney)', offset: 10 },
  { value: 'GMT+11', label: 'GMT+11 (Solomon Islands)', offset: 11 },
  { value: 'GMT+12', label: 'GMT+12 (New Zealand)', offset: 12 },
];
