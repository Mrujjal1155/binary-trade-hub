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
  canUndo: boolean;
  canRedo: boolean;
  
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
  undo: () => void;
  redo: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);
const MAX_HISTORY = 50;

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

const TWO_POINT_TOOLS = ['trendline', 'horizontal', 'vertical', 'ray', 'fibonacci', 'rectangle', 'ellipse', 'arrow', 'measure', 'arc', 'crossline', 'curve', 'cyclic_lines', 'date_range', 'date_price_range', 'disjoint_channel', 'extended_line', 'fibonacci_fan', 'flat_top_bottom', 'gann_box', 'parallel_channel', 'pitchfan', 'pitchfork', 'price_range', 'trend_angle', 'triangle', 'andrews_pitchfork', 'schiff_pitchfork', 'xabcd_pattern', 'head_shoulders', 'elliott_wave', 'cypher_pattern', 'abcd_pattern', 'fib_extension', 'fib_channel', 'fib_timezone', 'linear_regression', 'speed_resistance'];

export function useChartDrawings(marketSymbol?: string, timeframe?: number): UseChartDrawingsReturn {
  const storageKey = getStorageKey(marketSymbol, timeframe);
  const [drawings, setDrawings] = useState<Drawing[]>(() => loadDrawings(storageKey));
  const [activeTool, setActiveTool] = useState<DrawingTool>('none');
  const [activeDrawing, setActiveDrawing] = useState<Drawing | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [drawingColor, setDrawingColor] = useState('#fbbf24');
  
  const isDrawingRef = useRef(false);

  // Undo/Redo history stack
  const undoStackRef = useRef<Drawing[][]>([]);
  const redoStackRef = useRef<Drawing[][]>([]);
  const [historyVersion, setHistoryVersion] = useState(0); // trigger re-renders for canUndo/canRedo
  const skipHistoryRef = useRef(false);

  const pushToUndoStack = useCallback((prevDrawings: Drawing[]) => {
    undoStackRef.current = [...undoStackRef.current.slice(-(MAX_HISTORY - 1)), prevDrawings];
    redoStackRef.current = []; // clear redo on new action
    setHistoryVersion(v => v + 1);
  }, []);

  // Wrapper that records history before mutating
  const setDrawingsWithHistory = useCallback((updater: Drawing[] | ((prev: Drawing[]) => Drawing[])) => {
    setDrawings(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (!skipHistoryRef.current) {
        pushToUndoStack(prev);
      }
      return next;
    });
  }, [pushToUndoStack]);

  // Reload drawings when market/timeframe changes
  useEffect(() => {
    const loaded = loadDrawings(storageKey);
    skipHistoryRef.current = true;
    setDrawings(loaded);
    skipHistoryRef.current = false;
    undoStackRef.current = [];
    redoStackRef.current = [];
    setHistoryVersion(v => v + 1);
  }, [storageKey]);

  // Persist drawings on change
  useEffect(() => {
    saveDrawings(storageKey, drawings);
  }, [drawings, storageKey]);

  const undo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current.pop()!;
    setDrawings(current => {
      redoStackRef.current.push(current);
      return prev;
    });
    setSelectedDrawingId(null);
    setHistoryVersion(v => v + 1);
  }, []);

  const redo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current.pop()!;
    setDrawings(current => {
      undoStackRef.current.push(current);
      return next;
    });
    setSelectedDrawingId(null);
    setHistoryVersion(v => v + 1);
  }, []);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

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
    
    if (TWO_POINT_TOOLS.includes(activeTool)) {
      newDrawing.points.push({ ...point });
    }
    
    if (activeTool === 'text') {
      const text = prompt('Enter text:', 'Note');
      if (!text) {
        isDrawingRef.current = false;
        return;
      }
      newDrawing.text = text;
      newDrawing.completed = true;
      setDrawingsWithHistory(prev => [...prev, newDrawing]);
      isDrawingRef.current = false;
      return;
    }
    
    setActiveDrawing(newDrawing);
  }, [activeTool, drawingColor, setDrawingsWithHistory]);

  const handleDrawingMove = useCallback((price: number, timeMs: number) => {
    if (!isDrawingRef.current || !activeDrawing) return;
    
    setActiveDrawing(prev => {
      if (!prev) return null;
      
      const points = [...prev.points];
      
      if (TWO_POINT_TOOLS.includes(prev.type)) {
        points[points.length - 1] = { price, timeMs };
      }
      
      if (prev.type === 'horizontal') {
        points[0] = { ...points[0], price };
        points[1] = { price, timeMs };
      }
      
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
    
    const points = [...finalDrawing.points];
    if (points.length > 1) {
      points[points.length - 1] = { price, timeMs };
    }
    finalDrawing.points = points;
    
    setDrawingsWithHistory(prev => [...prev, finalDrawing]);
    setActiveDrawing(null);
    setActiveTool('none');
  }, [activeDrawing, setDrawingsWithHistory]);

  const selectDrawing = useCallback((id: string | null) => {
    setSelectedDrawingId(id);
  }, []);

  const deleteDrawing = useCallback((id: string) => {
    setDrawingsWithHistory(prev => prev.filter(d => d.id !== id));
    if (selectedDrawingId === id) {
      setSelectedDrawingId(null);
    }
  }, [selectedDrawingId, setDrawingsWithHistory]);

  const clearAllDrawings = useCallback(() => {
    setDrawingsWithHistory([]);
    setSelectedDrawingId(null);
    setActiveDrawing(null);
  }, [setDrawingsWithHistory]);

  const updateDrawing = useCallback((id: string, updates: Partial<Drawing>) => {
    setDrawingsWithHistory(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  }, [setDrawingsWithHistory]);

  const moveDrawing = useCallback((id: string, deltaPrice: number, deltaTimeMs: number) => {
    // Move doesn't push history on every pixel — use raw setDrawings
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
    // Resize doesn't push history on every pixel — use raw setDrawings
    setDrawings(prev => prev.map(d => {
      if (d.id !== id) return d;
      const points = [...d.points];
      if (pointIndex >= 0 && pointIndex < points.length) {
        points[pointIndex] = { price, timeMs };
      }
      return { ...d, points };
    }));
  }, []);

  const canUndo = undoStackRef.current.length > 0;
  const canRedo = redoStackRef.current.length > 0;

  return {
    drawings,
    activeTool,
    activeDrawing,
    selectedDrawingId,
    drawingColor,
    canUndo,
    canRedo,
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
    undo,
    redo,
  };
}
