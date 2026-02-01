import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  ChartSettings, 
  DEFAULT_CHART_SETTINGS, 
  TimezoneOption,
  TIMEZONE_OPTIONS 
} from '@/types/chartSettings';

const STORAGE_KEY = 'chart_settings_v1';

export function useChartSettings() {
  const [settings, setSettings] = useState<ChartSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Merge with defaults to handle any new fields
        return { ...DEFAULT_CHART_SETTINGS, ...parsed };
      }
    } catch (e) {
      console.warn('Failed to load chart settings:', e);
    }
    return DEFAULT_CHART_SETTINGS;
  });

  // Persist to localStorage whenever settings change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to save chart settings:', e);
    }
  }, [settings]);

  // Update individual settings
  const setBullishColor = useCallback((color: string) => {
    setSettings(prev => ({
      ...prev,
      candleColors: { ...prev.candleColors, bullish: color }
    }));
  }, []);

  const setBearishColor = useCallback((color: string) => {
    setSettings(prev => ({
      ...prev,
      candleColors: { ...prev.candleColors, bearish: color }
    }));
  }, []);

  const setBackgroundImage = useCallback((imageUrl: string | null) => {
    setSettings(prev => ({
      ...prev,
      background: { ...prev.background, imageUrl }
    }));
  }, []);

  const setBackgroundOpacity = useCallback((opacity: number) => {
    setSettings(prev => ({
      ...prev,
      background: { ...prev.background, opacity: Math.max(5, Math.min(100, opacity)) }
    }));
  }, []);

  const setTimezone = useCallback((timezone: TimezoneOption) => {
    setSettings(prev => ({ ...prev, timezone }));
  }, []);

  const setShowGrid = useCallback((show: boolean) => {
    setSettings(prev => ({
      ...prev,
      behavior: { ...prev.behavior, showGrid: show }
    }));
  }, []);

  const setShowPriceScale = useCallback((show: boolean) => {
    setSettings(prev => ({
      ...prev,
      behavior: { ...prev.behavior, showPriceScale: show }
    }));
  }, []);

  const setShowTimeScale = useCallback((show: boolean) => {
    setSettings(prev => ({
      ...prev,
      behavior: { ...prev.behavior, showTimeScale: show }
    }));
  }, []);

  const setSmoothAnimations = useCallback((enabled: boolean) => {
    setSettings(prev => ({
      ...prev,
      behavior: { ...prev.behavior, smoothAnimations: enabled }
    }));
  }, []);

  const setCandleSpacing = useCallback((spacing: number) => {
    setSettings(prev => ({
      ...prev,
      candleAppearance: { ...prev.candleAppearance, spacing: Math.max(1, Math.min(10, spacing)) }
    }));
  }, []);

  const setCandleThickness = useCallback((thickness: number) => {
    setSettings(prev => ({
      ...prev,
      candleAppearance: { ...prev.candleAppearance, thickness: Math.max(1, Math.min(10, thickness)) }
    }));
  }, []);

  const resetToDefaults = useCallback(() => {
    setSettings(DEFAULT_CHART_SETTINGS);
  }, []);

  // Get current timezone offset in milliseconds
  const timezoneOffsetMs = useMemo(() => {
    const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
    if (!option || settings.timezone === 'LOCAL') {
      return 0; // No adjustment for local time
    }
    // Calculate difference between local and target timezone
    const localOffset = new Date().getTimezoneOffset() * 60000; // Local offset from UTC in ms
    const targetOffset = option.offset * 3600000; // Target offset from UTC in ms
    return localOffset + targetOffset; // Combined adjustment
  }, [settings.timezone]);

  // Helper to format time in the selected timezone
  const formatTimeInTimezone = useCallback((timestamp: number): string => {
    const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
    
    if (!option) {
      return new Date(timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    }

    if (settings.timezone === 'LOCAL') {
      return new Date(timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    }

    if (settings.timezone === 'UTC') {
      return new Date(timestamp).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        hour12: false,
        timeZone: 'UTC'
      });
    }

    // For GMT offsets, calculate manually
    const date = new Date(timestamp);
    const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
    const targetTime = new Date(utcTime + (option.offset * 3600000));
    return targetTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }, [settings.timezone]);

  // Get timestamp adjusted for timezone (for display)
  const getAdjustedTimestamp = useCallback((timestamp: number): number => {
    const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
    if (!option || settings.timezone === 'LOCAL') {
      return timestamp;
    }
    
    const date = new Date(timestamp);
    const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
    return utcTime + (option.offset * 3600000);
  }, [settings.timezone]);

  // Format date in timezone
  const formatDateInTimezone = useCallback((timestamp: number): string => {
    const option = TIMEZONE_OPTIONS.find(tz => tz.value === settings.timezone);
    
    if (!option || settings.timezone === 'LOCAL') {
      return new Date(timestamp).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }

    const date = new Date(timestamp);
    const utcTime = date.getTime() + (date.getTimezoneOffset() * 60000);
    const targetTime = new Date(utcTime + (option.offset * 3600000));
    return targetTime.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }, [settings.timezone]);

  return {
    settings,
    setSettings,
    setBullishColor,
    setBearishColor,
    setBackgroundImage,
    setBackgroundOpacity,
    setTimezone,
    setShowGrid,
    setShowPriceScale,
    setShowTimeScale,
    setSmoothAnimations,
    setCandleSpacing,
    setCandleThickness,
    resetToDefaults,
    formatTimeInTimezone,
    getAdjustedTimestamp,
    formatDateInTimezone,
    timezoneOffsetMs,
  };
}
