import React, { useState } from 'react';
import { 
  Minus, 
  TrendingUp, 
  ArrowRight, 
  Square, 
  Circle, 
  Type, 
  Ruler, 
  Trash2, 
  Undo2,
  MousePointer,
  ChevronDown,
  Lock,
  Unlock
} from 'lucide-react';
import { DrawingTool } from '@/hooks/useChartDrawings';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useIsMobile } from '@/hooks/use-mobile';

interface ChartDrawingToolsProps {
  activeTool: DrawingTool;
  setActiveTool: (tool: DrawingTool) => void;
  drawingColor: string;
  setDrawingColor: (color: string) => void;
  onUndo: () => void;
  onClearAll: () => void;
  hasDrawings: boolean;
  isLocked?: boolean;
  onToggleLock?: () => void;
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

// Tool categories for organized display
const TOOL_CATEGORIES = [
  {
    name: 'Lines',
    tools: [
      { id: 'trendline' as DrawingTool, icon: <TrendingUp className="w-4 h-4" />, label: 'Trend Line', shortcut: 'T' },
      { id: 'horizontal' as DrawingTool, icon: <Minus className="w-4 h-4" />, label: 'Horizontal', shortcut: 'H' },
      { id: 'ray' as DrawingTool, icon: <ArrowRight className="w-4 h-4" />, label: 'Ray' },
    ]
  },
  {
    name: 'Fibonacci',
    tools: [
      { id: 'fibonacci' as DrawingTool, icon: <FibonacciIcon />, label: 'Fib Retracement', shortcut: 'F' },
    ]
  },
  {
    name: 'Shapes',
    tools: [
      { id: 'rectangle' as DrawingTool, icon: <Square className="w-4 h-4" />, label: 'Rectangle', shortcut: 'R' },
      { id: 'ellipse' as DrawingTool, icon: <Circle className="w-4 h-4" />, label: 'Ellipse' },
      { id: 'arrow' as DrawingTool, icon: <ArrowRight className="w-4 h-4" />, label: 'Arrow' },
    ]
  },
  {
    name: 'Annotation',
    tools: [
      { id: 'text' as DrawingTool, icon: <Type className="w-4 h-4" />, label: 'Text' },
      { id: 'measure' as DrawingTool, icon: <Ruler className="w-4 h-4" />, label: 'Measure' },
    ]
  }
];

// Custom Fibonacci icon
function FibonacciIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 14L14 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M2 10.5H14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1" opacity="0.7"/>
      <path d="M2 7H14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1" opacity="0.5"/>
      <path d="M2 4.5H14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1" opacity="0.7"/>
    </svg>
  );
}

const ChartDrawingTools: React.FC<ChartDrawingToolsProps> = ({
  activeTool,
  setActiveTool,
  drawingColor,
  setDrawingColor,
  onUndo,
  onClearAll,
  hasDrawings,
  isLocked = false,
  onToggleLock,
}) => {
  const isMobile = useIsMobile();
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const handleToolClick = (toolId: DrawingTool) => {
    setActiveTool(toolId);
    setExpandedCategory(null);
  };

  return (
    <div className="flex items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 bg-card/80 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg flex-wrap">
      {/* Select Tool */}
      <button
        onClick={() => setActiveTool('none')}
        className={`p-1.5 sm:p-2 rounded-md transition-all ${
          activeTool === 'none'
            ? 'bg-primary text-primary-foreground shadow-md'
            : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
        }`}
        title="Select (V)"
      >
        <MousePointer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>

      <div className="w-px h-5 sm:h-6 bg-border/50" />

      {/* Tool Categories */}
      <div className="flex items-center gap-0.5 sm:gap-1">
        {TOOL_CATEGORIES.map(category => (
          <div key={category.name} className="relative">
            {category.tools.length === 1 ? (
              // Single tool - direct button
              <button
                onClick={() => handleToolClick(category.tools[0].id)}
                className={`p-1.5 sm:p-2 rounded-md transition-all flex items-center gap-1 ${
                  activeTool === category.tools[0].id
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
                }`}
                title={`${category.tools[0].label}${category.tools[0].shortcut ? ` (${category.tools[0].shortcut})` : ''}`}
              >
                <span className="[&>svg]:w-3.5 [&>svg]:h-3.5 sm:[&>svg]:w-4 sm:[&>svg]:h-4">{category.tools[0].icon}</span>
              </button>
            ) : (
              // Multiple tools - dropdown
              <Collapsible 
                open={expandedCategory === category.name}
                onOpenChange={(open) => setExpandedCategory(open ? category.name : null)}
              >
                <CollapsibleTrigger asChild>
                  <button
                    className={`p-1.5 sm:p-2 rounded-md transition-all flex items-center gap-0.5 ${
                      category.tools.some(t => t.id === activeTool)
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                    title={category.name}
                  >
                    <span className="[&>svg]:w-3.5 [&>svg]:h-3.5 sm:[&>svg]:w-4 sm:[&>svg]:h-4">
                      {category.tools.find(t => t.id === activeTool)?.icon || category.tools[0].icon}
                    </span>
                    <ChevronDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 opacity-60" />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="absolute top-full left-0 mt-1 z-50">
                  <div className="bg-card border border-border rounded-lg shadow-xl py-1 min-w-[140px]">
                    {category.tools.map(tool => (
                      <button
                        key={tool.id}
                        onClick={() => handleToolClick(tool.id)}
                        className={`w-full px-3 py-2 flex items-center gap-2 text-left text-sm transition-colors ${
                          activeTool === tool.id
                            ? 'bg-primary/20 text-primary'
                            : 'hover:bg-secondary text-foreground'
                        }`}
                      >
                        {tool.icon}
                        <span>{tool.label}</span>
                        {tool.shortcut && (
                          <span className="ml-auto text-xs text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                            {tool.shortcut}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}
          </div>
        ))}
      </div>

      <div className="w-px h-5 sm:h-6 bg-border/50" />

      {/* Color Picker - Show fewer on mobile */}
      <div className="flex items-center gap-0.5">
        {DRAWING_COLORS.slice(0, isMobile ? 4 : 6).map(color => (
          <button
            key={color}
            onClick={() => setDrawingColor(color)}
            className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 transition-all hover:scale-110 ${
              drawingColor === color 
                ? 'border-foreground scale-110 shadow-md' 
                : 'border-transparent hover:border-foreground/30'
            }`}
            style={{ backgroundColor: color }}
            title={color}
          />
        ))}
      </div>

      <div className="w-px h-5 sm:h-6 bg-border/50" />

      {/* Lock Mode Toggle */}
      {onToggleLock && (
        <button
          onClick={onToggleLock}
          className={`p-1.5 sm:p-2 rounded-md transition-all ${
            isLocked
              ? 'bg-warning/20 text-warning border border-warning/30'
              : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
          }`}
          title={isLocked ? 'Unlock Drawing Mode' : 'Lock Drawing Mode'}
        >
          {isLocked ? <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Unlock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
        </button>
      )}

      {/* Actions */}
      <button
        onClick={onUndo}
        disabled={!hasDrawings}
        className="p-1.5 sm:p-2 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>

      <button
        onClick={onClearAll}
        disabled={!hasDrawings}
        className="p-1.5 sm:p-2 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        title="Clear All"
      >
        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
    </div>
  );
};

export default ChartDrawingTools;
