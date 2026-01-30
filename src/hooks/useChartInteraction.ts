import { useState, useCallback, useRef, useEffect } from 'react';
import { Candle } from './useCandleEngine';

interface UseChartInteractionProps {
  totalCandles: number;
  minVisibleCandles?: number;
  maxVisibleCandles?: number;
  defaultVisibleCandles?: number;
  maxHistoryCandles?: number;
}

// Unlimited zoom - very wide range
const UNLIMITED_MIN_CANDLES = 2;
const UNLIMITED_MAX_CANDLES = 500;

interface ChartInteractionState {
  visibleCandleCount: number;
  panOffset: number; // How many candles we've scrolled back from live
  isAtLive: boolean;
  isDragging: boolean;
  isPinching: boolean;
}

export function useChartInteraction({
  totalCandles,
  minVisibleCandles = UNLIMITED_MIN_CANDLES,
  maxVisibleCandles = UNLIMITED_MAX_CANDLES,
  defaultVisibleCandles = 15,
  maxHistoryCandles = 500,
}: UseChartInteractionProps) {
  const [state, setState] = useState<ChartInteractionState>({
    visibleCandleCount: defaultVisibleCandles,
    panOffset: 0,
    isAtLive: true,
    isDragging: false,
    isPinching: false,
  });

  const dragStartX = useRef<number | null>(null);
  const dragStartOffset = useRef<number>(0);
  const lastTouchDistance = useRef<number | null>(null);
  const lastTouchCenter = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Prevent page zoom when interacting with chart
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const preventZoom = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    container.addEventListener('touchmove', preventZoom, { passive: false });
    container.addEventListener('gesturestart', preventGesture);
    container.addEventListener('gesturechange', preventGesture);
    container.addEventListener('gestureend', preventGesture);

    return () => {
      container.removeEventListener('touchmove', preventZoom);
      container.removeEventListener('gesturestart', preventGesture);
      container.removeEventListener('gesturechange', preventGesture);
      container.removeEventListener('gestureend', preventGesture);
    };
  }, []);

  // Calculate visible candle range
  const getVisibleRange = useCallback(() => {
    const endIndex = Math.max(0, totalCandles - state.panOffset);
    const startIndex = Math.max(0, endIndex - state.visibleCandleCount);
    return { startIndex, endIndex };
  }, [totalCandles, state.panOffset, state.visibleCandleCount]);

  // Zoom in (show fewer candles)
  const zoomIn = useCallback(() => {
    setState(prev => ({
      ...prev,
      visibleCandleCount: Math.max(minVisibleCandles, prev.visibleCandleCount - 5),
    }));
  }, [minVisibleCandles]);

  // Zoom out (show more candles)
  const zoomOut = useCallback(() => {
    setState(prev => ({
      ...prev,
      visibleCandleCount: Math.min(maxVisibleCandles, prev.visibleCandleCount + 5),
    }));
  }, [maxVisibleCandles]);

  // Set specific zoom level
  const setZoom = useCallback((count: number) => {
    setState(prev => ({
      ...prev,
      visibleCandleCount: Math.max(minVisibleCandles, Math.min(maxVisibleCandles, count)),
    }));
  }, [minVisibleCandles, maxVisibleCandles]);

  // Pan left (view older candles)
  const panLeft = useCallback((amount: number = 5) => {
    setState(prev => {
      const maxPan = Math.max(0, totalCandles - prev.visibleCandleCount);
      const newOffset = Math.min(maxPan, prev.panOffset + amount);
      return {
        ...prev,
        panOffset: newOffset,
        isAtLive: newOffset === 0,
      };
    });
  }, [totalCandles]);

  // Pan right (view newer candles)
  const panRight = useCallback((amount: number = 5) => {
    setState(prev => {
      const newOffset = Math.max(0, prev.panOffset - amount);
      return {
        ...prev,
        panOffset: newOffset,
        isAtLive: newOffset === 0,
      };
    });
  }, []);

  // Jump to live view
  const goToLive = useCallback(() => {
    setState(prev => ({
      ...prev,
      panOffset: 0,
      isAtLive: true,
    }));
  }, []);

  // Reset to default state
  const reset = useCallback(() => {
    setState({
      visibleCandleCount: defaultVisibleCandles,
      panOffset: 0,
      isAtLive: true,
      isDragging: false,
      isPinching: false,
    });
  }, [defaultVisibleCandles]);

  // Mouse wheel handler for zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.ctrlKey || e.metaKey) {
      // Zoom
      if (e.deltaY < 0) {
        zoomIn();
      } else {
        zoomOut();
      }
    } else {
      // Pan horizontally
      const panAmount = Math.ceil(Math.abs(e.deltaY) / 30);
      if (e.deltaY > 0) {
        panLeft(panAmount);
      } else {
        panRight(panAmount);
      }
    }
  }, [zoomIn, zoomOut, panLeft, panRight]);

  // Mouse drag handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    dragStartX.current = e.clientX;
    dragStartOffset.current = state.panOffset;
    setState(prev => ({ ...prev, isDragging: true }));
  }, [state.panOffset]);

  const handleMouseMove = useCallback((e: React.MouseEvent, chartWidth: number, candleWidth: number) => {
    if (!state.isDragging || dragStartX.current === null) return;

    const deltaX = e.clientX - dragStartX.current;
    const candlesDelta = Math.round(deltaX / candleWidth);
    const maxPan = Math.max(0, totalCandles - state.visibleCandleCount);
    const newOffset = Math.max(0, Math.min(maxPan, dragStartOffset.current - candlesDelta));

    setState(prev => ({
      ...prev,
      panOffset: newOffset,
      isAtLive: newOffset === 0,
    }));
  }, [state.isDragging, state.visibleCandleCount, totalCandles]);

  const handleMouseUp = useCallback(() => {
    dragStartX.current = null;
    setState(prev => ({ ...prev, isDragging: false }));
  }, []);

  // Touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      // Single finger - pan
      dragStartX.current = e.touches[0].clientX;
      dragStartOffset.current = state.panOffset;
      setState(prev => ({ ...prev, isDragging: true }));
    } else if (e.touches.length === 2) {
      // Two fingers - pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );
      lastTouchDistance.current = distance;
      lastTouchCenter.current = {
        x: (touch1.clientX + touch2.clientX) / 2,
        y: (touch1.clientY + touch2.clientY) / 2,
      };
      setState(prev => ({ ...prev, isPinching: true, isDragging: false }));
    }
  }, [state.panOffset]);

  const handleTouchMove = useCallback((e: React.TouchEvent, chartWidth: number, candleWidth: number) => {
    if (e.touches.length === 1 && state.isDragging && dragStartX.current !== null) {
      // Pan
      const deltaX = e.touches[0].clientX - dragStartX.current;
      const candlesDelta = Math.round(deltaX / candleWidth);
      const maxPan = Math.max(0, totalCandles - state.visibleCandleCount);
      const newOffset = Math.max(0, Math.min(maxPan, dragStartOffset.current - candlesDelta));

      setState(prev => ({
        ...prev,
        panOffset: newOffset,
        isAtLive: newOffset === 0,
      }));
    } else if (e.touches.length === 2 && state.isPinching && lastTouchDistance.current !== null) {
      // Pinch zoom
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );
      
      const scale = distance / lastTouchDistance.current;
      
      if (Math.abs(scale - 1) > 0.02) {
        if (scale > 1) {
          zoomIn();
        } else {
          zoomOut();
        }
        lastTouchDistance.current = distance;
      }
    }
  }, [state.isDragging, state.isPinching, state.visibleCandleCount, totalCandles, zoomIn, zoomOut]);

  const handleTouchEnd = useCallback(() => {
    dragStartX.current = null;
    lastTouchDistance.current = null;
    lastTouchCenter.current = null;
    setState(prev => ({ ...prev, isDragging: false, isPinching: false }));
  }, []);

  // Double tap/click to reset
  const lastTapTime = useRef<number>(0);
  const handleDoubleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapTime.current < 300) {
      goToLive();
      reset();
    }
    lastTapTime.current = now;
  }, [goToLive, reset]);

  return {
    containerRef,
    state,
    getVisibleRange,
    zoomIn,
    zoomOut,
    setZoom,
    panLeft,
    panRight,
    goToLive,
    reset,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleDoubleTap,
  };
}
