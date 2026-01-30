import React from 'react';
import { 
  Minus, 
  TrendingUp, 
  ArrowRight, 
  Square, 
  Circle, 
  Type, 
  Crosshair, 
  Ruler, 
  Trash2, 
  Undo2,
  MousePointer,
  GitBranch,
  MoreHorizontal,
  X
} from 'lucide-react';
import { DrawingTool } from '@/hooks/useChartDrawings';

interface ChartDrawingToolsProps {
  activeTool: DrawingTool;
  setActiveTool: (tool: DrawingTool) => void;
  drawingColor: string;
  setDrawingColor: (color: string) => void;
  onUndo: () => void;
  onClearAll: () => void;
  hasDrawings: boolean;
}

const DRAWING_COLORS = [
  '#fbbf24', // Yellow
  '#22c55e', // Green
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#8b5cf6', // Purple
  '#f97316', // Orange
  '#06b6d4', // Cyan
  '#ffffff', // White
];

const TOOLS: { id: DrawingTool; icon: React.ReactNode; label: string; shortcut?: string }[] = [
  { id: 'none', icon: <MousePointer className="w-4 h-4" />, label: 'সিলেক্ট', shortcut: 'V' },
  { id: 'crosshair', icon: <Crosshair className="w-4 h-4" />, label: 'ক্রসহেয়ার', shortcut: 'C' },
  { id: 'trendline', icon: <TrendingUp className="w-4 h-4" />, label: 'ট্রেন্ড লাইন', shortcut: 'T' },
  { id: 'horizontal', icon: <Minus className="w-4 h-4" />, label: 'হরাইজন্টাল লাইন', shortcut: 'H' },
  { id: 'vertical', icon: <MoreHorizontal className="w-4 h-4 rotate-90" />, label: 'ভার্টিকাল লাইন' },
  { id: 'ray', icon: <ArrowRight className="w-4 h-4" />, label: 'রে' },
  { id: 'fibonacci', icon: <GitBranch className="w-4 h-4" />, label: 'ফিবোনাচ্চি', shortcut: 'F' },
  { id: 'rectangle', icon: <Square className="w-4 h-4" />, label: 'রেকট্যাঙ্গেল', shortcut: 'R' },
  { id: 'ellipse', icon: <Circle className="w-4 h-4" />, label: 'এলিপ্স' },
  { id: 'arrow', icon: <ArrowRight className="w-4 h-4" />, label: 'এরো' },
  { id: 'text', icon: <Type className="w-4 h-4" />, label: 'টেক্সট' },
  { id: 'measure', icon: <Ruler className="w-4 h-4" />, label: 'মেজার' },
];

const ChartDrawingTools: React.FC<ChartDrawingToolsProps> = ({
  activeTool,
  setActiveTool,
  drawingColor,
  setDrawingColor,
  onUndo,
  onClearAll,
  hasDrawings,
}) => {
  return (
    <div className="flex items-center gap-1 p-1 bg-secondary/50 rounded-lg">
      {/* Drawing Tools */}
      <div className="flex items-center gap-0.5">
        {TOOLS.map(tool => (
          <button
            key={tool.id}
            onClick={() => setActiveTool(tool.id)}
            className={`p-1.5 rounded transition-all ${
              activeTool === tool.id
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
            }`}
            title={`${tool.label}${tool.shortcut ? ` (${tool.shortcut})` : ''}`}
          >
            {tool.icon}
          </button>
        ))}
      </div>
      
      <div className="w-px h-6 bg-border/50 mx-1" />
      
      {/* Color Picker */}
      <div className="flex items-center gap-1">
        {DRAWING_COLORS.map(color => (
          <button
            key={color}
            onClick={() => setDrawingColor(color)}
            className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
              drawingColor === color ? 'border-foreground scale-110' : 'border-transparent'
            }`}
            style={{ backgroundColor: color }}
            title={color}
          />
        ))}
      </div>
      
      <div className="w-px h-6 bg-border/50 mx-1" />
      
      {/* Actions */}
      <button
        onClick={onUndo}
        disabled={!hasDrawings}
        className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        title="আনডু (Ctrl+Z)"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      
      <button
        onClick={onClearAll}
        disabled={!hasDrawings}
        className="p-1.5 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        title="সব মুছুন"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};

export default ChartDrawingTools;
