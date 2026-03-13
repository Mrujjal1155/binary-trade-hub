import { useState, useCallback, useRef, useEffect } from 'react';

export type DrawingTool = 
  | 'none'
  | 'trendline'
  | 'horizontal'
  | 'vertical'
  | 'ray'
  | 'fibonacci'
  | 'rectangle'
  | 'ellipse'
  | 'arrow'
  | 'text'
  | 'crosshair'
  | 'measure'
  | 'arc'
  | 'crossline'
  | 'curve'
  | 'cyclic_lines'
  | 'date_range'
  | 'date_price_range'
  | 'disjoint_channel'
  | 'extended_line'
  | 'fibonacci_fan'
  | 'flat_top_bottom'
  | 'gann_box'
  | 'parallel_channel'
  | 'pitchfan'
  | 'pitchfork'
  | 'price_range'
  | 'trend_angle'
  | 'triangle'
  | 'andrews_pitchfork'
  | 'schiff_pitchfork'
  | 'xabcd_pattern'
  | 'head_shoulders'
  | 'elliott_wave'
  | 'cypher_pattern'
  | 'abcd_pattern'
  | 'fib_extension'
  | 'fib_channel'
  | 'fib_timezone'
  | 'linear_regression'
  | 'speed_resistance';

export interface DrawingPoint {
  price: number;
  timeMs: number;
}

export interface Drawing {
  id: string;
  type: DrawingTool;
  points: DrawingPoint[];
  color: string;
  strokeWidth: number;
  text?: string;
  completed: boolean;
}

export interface UseChartDrawingsReturn {
  drawings: Drawing[];
  activeTool: DrawingTool;
  activeDrawing: Drawing | null;
  selectedDrawingId: string | null;
  drawingColor: string;
  
  setActiveTool: (tool: DrawingTool) => void;
  setDrawingColor: (color: string) => void;
  
  handleDrawingStart: (price: number, timeMs: number) => void;
  handleDrawingMove: (price: number, timeMs: number) => void;
  handleDrawingEnd: (price: number, timeMs: number) => void;
  
  selectDrawing: (id: string | null) => void;
  deleteDrawing: (id: string) => void;
  updateDrawing: (id: string, updates: Partial<Drawing>) => void;
  moveDrawing: (id: string, deltaPrice: number, deltaTimeMs: number) => void;
  resizeDrawingPoint: (id: string, pointIndex: number, price: number, timeMs: number) => void;
  clearAllDrawings: () => void;
  undoLastDrawing: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

function getStorageKey(marketSymbol?: string, timeframe?: number): string {
  const mkt = marketSymbol || 'default';
  const tf = timeframe || 60;
  return `chart_drawings_${mkt}_${tf}`;
}

function loadDrawings(key: string): Drawing[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveDrawings(key: string, drawings: Drawing[]) {
  try {
    localStorage.setItem(key, JSON.stringify(drawings));
  } catch {}
}

export function useChartDrawings(marketSymbol?: string, timeframe?: number): UseChartDrawingsReturn {
  const storageKey = getStorageKey(marketSymbol, timeframe);
  const [drawings, setDrawings] = useState<Drawing[]>(() => loadDrawings(storageKey));
  const [activeTool, setActiveTool] = useState<DrawingTool>('none');
  const [activeDrawing, setActiveDrawing] = useState<Drawing | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [drawingColor, setDrawingColor] = useState('#fbbf24');
  
  const isDrawingRef = useRef(false);

  // Reload drawings when market/timeframe changes
  useEffect(() => {
    setDrawings(loadDrawings(storageKey));
  }, [storageKey]);

  // Persist drawings on change
  useEffect(() => {
    saveDrawings(storageKey, drawings);
  }, [drawings, storageKey]);

  const handleDrawingStart = useCallback((price: number, timeMs: number) => {
    if (activeTool === 'none' || activeTool === 'crosshair') return;
    
    isDrawingRef.current = true;
    
    const point: DrawingPoint = { price, timeMs };
    const newDrawing: Drawing = {
      id: generateId(),
      type: activeTool,
      points: [point],
      color: drawingColor,
      strokeWidth: 2,
      completed: false,
    };
    
    // For tools that need 2 points, add second point (will be updated on move)
    if (['trendline', 'horizontal', 'vertical', 'ray', 'fibonacci', 'rectangle', 'ellipse', 'arrow', 'measure', 'arc', 'crossline', 'curve', 'cyclic_lines', 'date_range', 'date_price_range', 'disjoint_channel', 'extended_line', 'fibonacci_fan', 'flat_top_bottom', 'gann_box', 'parallel_channel', 'pitchfan', 'pitchfork', 'price_range', 'trend_angle', 'triangle', 'andrews_pitchfork', 'schiff_pitchfork', 'xabcd_pattern', 'head_shoulders', 'elliott_wave', 'cypher_pattern', 'abcd_pattern', 'fib_extension', 'fib_channel', 'fib_timezone', 'linear_regression', 'speed_resistance'].includes(activeTool)) {
      newDrawing.points.push({ ...point });
    }
    
    // For text, prompt for text input
    if (activeTool === 'text') {
      const text = prompt('Enter text:', 'Note');
      if (!text) {
        isDrawingRef.current = false;
        return;
      }
      newDrawing.text = text;
      newDrawing.completed = true;
      setDrawings(prev => [...prev, newDrawing]);
      isDrawingRef.current = false;
      return;
    }
    
    setActiveDrawing(newDrawing);
  }, [activeTool, drawingColor]);

  const handleDrawingMove = useCallback((price: number, timeMs: number) => {
    if (!isDrawingRef.current || !activeDrawing) return;
    
    setActiveDrawing(prev => {
      if (!prev) return null;
      
      const points = [...prev.points];
      
      // Update the last point for 2-point tools
      if (['trendline', 'ray', 'fibonacci', 'rectangle', 'ellipse', 'arrow', 'measure', 'arc', 'crossline', 'curve', 'cyclic_lines', 'date_range', 'date_price_range', 'disjoint_channel', 'extended_line', 'fibonacci_fan', 'flat_top_bottom', 'gann_box', 'parallel_channel', 'pitchfan', 'pitchfork', 'price_range', 'trend_angle', 'triangle', 'andrews_pitchfork', 'schiff_pitchfork', 'xabcd_pattern', 'head_shoulders', 'elliott_wave', 'cypher_pattern', 'abcd_pattern', 'fib_extension', 'fib_channel', 'fib_timezone', 'linear_regression', 'speed_resistance'].includes(prev.type)) {
        points[points.length - 1] = { price, timeMs };
      }
      
      // Horizontal line - only price changes
      if (prev.type === 'horizontal') {
        points[0] = { ...points[0], price };
        points[1] = { price, timeMs };
      }
      
      // Vertical line - only time changes
      if (prev.type === 'vertical') {
        points[0] = { ...points[0], timeMs };
        points[1] = { price, timeMs };
      }
      
      return { ...prev, points };
    });
  }, [activeDrawing]);

  const handleDrawingEnd = useCallback((price: number, timeMs: number) => {
    if (!isDrawingRef.current || !activeDrawing) return;
    
    isDrawingRef.current = false;
    
    const finalDrawing: Drawing = {
      ...activeDrawing,
      completed: true,
    };
    
    // Update last point
    const points = [...finalDrawing.points];
    if (points.length > 1) {
      points[points.length - 1] = { price, timeMs };
    }
    finalDrawing.points = points;
    
    setDrawings(prev => [...prev, finalDrawing]);
    setActiveDrawing(null);
    // Auto-deactivate tool after completing a drawing
    setActiveTool('none');
  }, [activeDrawing]);

  const selectDrawing = useCallback((id: string | null) => {
    setSelectedDrawingId(id);
  }, []);

  const deleteDrawing = useCallback((id: string) => {
    setDrawings(prev => prev.filter(d => d.id !== id));
    if (selectedDrawingId === id) {
      setSelectedDrawingId(null);
    }
  }, [selectedDrawingId]);

  const clearAllDrawings = useCallback(() => {
    setDrawings([]);
    setSelectedDrawingId(null);
    setActiveDrawing(null);
  }, []);

  const undoLastDrawing = useCallback(() => {
    setDrawings(prev => prev.slice(0, -1));
  }, []);

  const updateDrawing = useCallback((id: string, updates: Partial<Drawing>) => {
    setDrawings(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  }, []);

  const moveDrawing = useCallback((id: string, deltaPrice: number, deltaTimeMs: number) => {
    setDrawings(prev => prev.map(d => {
      if (d.id !== id) return d;
      return {
        ...d,
        points: d.points.map(p => ({
          price: p.price + deltaPrice,
          timeMs: p.timeMs + deltaTimeMs,
        })),
      };
    }));
  }, []);

  const resizeDrawingPoint = useCallback((id: string, pointIndex: number, price: number, timeMs: number) => {
    setDrawings(prev => prev.map(d => {
      if (d.id !== id) return d;
      const points = [...d.points];
      if (pointIndex >= 0 && pointIndex < points.length) {
        points[pointIndex] = { price, timeMs };
      }
      return { ...d, points };
    }));
  }, []);

  return {
    drawings,
    activeTool,
    activeDrawing,
    selectedDrawingId,
    drawingColor,
    setActiveTool,
    setDrawingColor,
    handleDrawingStart,
    handleDrawingMove,
    handleDrawingEnd,
    selectDrawing,
    deleteDrawing,
    updateDrawing,
    moveDrawing,
    resizeDrawingPoint,
    clearAllDrawings,
    undoLastDrawing,
  };
}
