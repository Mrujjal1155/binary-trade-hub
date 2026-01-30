import { useState, useCallback, useRef } from 'react';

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
  | 'measure';

export interface DrawingPoint {
  x: number; // Chart X coordinate (0-800)
  y: number; // Chart Y coordinate (0-350)
  price?: number; // Price at this point
  time?: number; // Timestamp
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
  
  handleMouseDown: (x: number, y: number, price: number) => void;
  handleMouseMove: (x: number, y: number, price: number) => void;
  handleMouseUp: (x: number, y: number, price: number) => void;
  
  selectDrawing: (id: string | null) => void;
  deleteDrawing: (id: string) => void;
  clearAllDrawings: () => void;
  undoLastDrawing: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 11);

export function useChartDrawings(): UseChartDrawingsReturn {
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [activeTool, setActiveTool] = useState<DrawingTool>('none');
  const [activeDrawing, setActiveDrawing] = useState<Drawing | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [drawingColor, setDrawingColor] = useState('#fbbf24');
  
  const isDrawingRef = useRef(false);

  const handleMouseDown = useCallback((x: number, y: number, price: number) => {
    if (activeTool === 'none' || activeTool === 'crosshair') return;
    
    isDrawingRef.current = true;
    
    const newDrawing: Drawing = {
      id: generateId(),
      type: activeTool,
      points: [{ x, y, price }],
      color: drawingColor,
      strokeWidth: 2,
      completed: false,
    };
    
    // For tools that need 2 points
    if (['trendline', 'horizontal', 'vertical', 'ray', 'fibonacci', 'rectangle', 'ellipse', 'arrow', 'measure'].includes(activeTool)) {
      newDrawing.points.push({ x, y, price });
    }
    
    // For text, prompt for text input
    if (activeTool === 'text') {
      const text = prompt('টেক্সট লিখুন:', 'Note');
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

  const handleMouseMove = useCallback((x: number, y: number, price: number) => {
    if (!isDrawingRef.current || !activeDrawing) return;
    
    setActiveDrawing(prev => {
      if (!prev) return null;
      
      const points = [...prev.points];
      
      // Update the last point for 2-point tools
      if (['trendline', 'ray', 'fibonacci', 'rectangle', 'ellipse', 'arrow', 'measure'].includes(prev.type)) {
        points[points.length - 1] = { x, y, price };
      }
      
      // Horizontal line - only Y changes
      if (prev.type === 'horizontal') {
        points[0] = { ...points[0], y, price };
        points[1] = { x, y, price };
      }
      
      // Vertical line - only X changes
      if (prev.type === 'vertical') {
        points[0] = { ...points[0], x };
        points[1] = { x, y, price };
      }
      
      return { ...prev, points };
    });
  }, [activeDrawing]);

  const handleMouseUp = useCallback((x: number, y: number, price: number) => {
    if (!isDrawingRef.current || !activeDrawing) return;
    
    isDrawingRef.current = false;
    
    // Finalize the drawing
    const finalDrawing: Drawing = {
      ...activeDrawing,
      completed: true,
    };
    
    // Update last point
    const points = [...finalDrawing.points];
    if (points.length > 1) {
      points[points.length - 1] = { x, y, price };
    }
    finalDrawing.points = points;
    
    setDrawings(prev => [...prev, finalDrawing]);
    setActiveDrawing(null);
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

  return {
    drawings,
    activeTool,
    activeDrawing,
    selectedDrawingId,
    drawingColor,
    setActiveTool,
    setDrawingColor,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    selectDrawing,
    deleteDrawing,
    clearAllDrawings,
    undoLastDrawing,
  };
}
