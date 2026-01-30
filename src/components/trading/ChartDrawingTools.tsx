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
  Unlock,
  Palette
} from 'lucide-react';
import { DrawingTool } from '@/hooks/useChartDrawings';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
      { id: 'trendline' as DrawingTool, icon: TrendingUp, label: 'Trend Line', shortcut: 'T' },
      { id: 'horizontal' as DrawingTool, icon: Minus, label: 'Horizontal', shortcut: 'H' },
      { id: 'ray' as DrawingTool, icon: ArrowRight, label: 'Ray' },
    ]
  },
  {
    name: 'Fibonacci',
    tools: [
      { id: 'fibonacci' as DrawingTool, icon: null, label: 'Fib Retracement', shortcut: 'F' },
    ]
  },
  {
    name: 'Shapes',
    tools: [
      { id: 'rectangle' as DrawingTool, icon: Square, label: 'Rectangle', shortcut: 'R' },
      { id: 'ellipse' as DrawingTool, icon: Circle, label: 'Ellipse' },
      { id: 'arrow' as DrawingTool, icon: ArrowRight, label: 'Arrow' },
    ]
  },
  {
    name: 'Annotation',
    tools: [
      { id: 'text' as DrawingTool, icon: Type, label: 'Text' },
      { id: 'measure' as DrawingTool, icon: Ruler, label: 'Measure' },
    ]
  }
];

// Custom Fibonacci icon
function FibonacciIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 14L14 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M2 10.5H14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1" opacity="0.7"/>
      <path d="M2 7H14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1" opacity="0.5"/>
      <path d="M2 4.5H14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1" opacity="0.7"/>
    </svg>
  );
}

// Tool icon renderer
function ToolIcon({ tool, className }: { tool: typeof TOOL_CATEGORIES[0]['tools'][0], className?: string }) {
  if (tool.id === 'fibonacci') {
    return <FibonacciIcon className={className} />;
  }
  if (tool.icon) {
    const IconComponent = tool.icon;
    return <IconComponent className={className} />;
  }
  return null;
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

  const iconSize = isMobile ? 'w-3 h-3' : 'w-4 h-4';
  const buttonPadding = isMobile ? 'p-1' : 'p-1.5';
  const dividerHeight = isMobile ? 'h-4' : 'h-6';

  return (
    <div className={`flex items-center ${isMobile ? 'gap-0.5' : 'gap-1'} ${isMobile ? 'p-0.5' : 'p-1.5'} bg-card/90 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg`}>
      {/* Select Tool */}
      <button
        onClick={() => setActiveTool('none')}
        className={`${buttonPadding} rounded-md transition-all ${
          activeTool === 'none'
            ? 'bg-primary text-primary-foreground shadow-md'
            : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
        }`}
        title="Select (V)"
      >
        <MousePointer className={iconSize} />
      </button>

      <div className={`w-px ${dividerHeight} bg-border/50`} />

      {/* Tool Categories - Compact on mobile */}
      <div className="flex items-center gap-0.5">
        {TOOL_CATEGORIES.map(category => (
          <div key={category.name} className="relative">
            {category.tools.length === 1 ? (
              <button
                onClick={() => handleToolClick(category.tools[0].id)}
                className={`${buttonPadding} rounded-md transition-all flex items-center ${
                  activeTool === category.tools[0].id
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
                }`}
                title={`${category.tools[0].label}${category.tools[0].shortcut ? ` (${category.tools[0].shortcut})` : ''}`}
              >
                <ToolIcon tool={category.tools[0]} className={iconSize} />
              </button>
            ) : (
              <Collapsible 
                open={expandedCategory === category.name}
                onOpenChange={(open) => setExpandedCategory(open ? category.name : null)}
              >
                <CollapsibleTrigger asChild>
                  <button
                    className={`${buttonPadding} rounded-md transition-all flex items-center gap-0.5 ${
                      category.tools.some(t => t.id === activeTool)
                        ? 'bg-primary text-primary-foreground shadow-md'
                        : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
                    }`}
                    title={category.name}
                  >
                    <ToolIcon 
                      tool={category.tools.find(t => t.id === activeTool) || category.tools[0]} 
                      className={iconSize} 
                    />
                    <ChevronDown className={isMobile ? 'w-2 h-2' : 'w-2.5 h-2.5'} style={{ opacity: 0.6 }} />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent className="absolute top-full left-0 mt-1 z-50">
                  <div className="bg-card border border-border rounded-lg shadow-xl py-1 min-w-[120px]">
                    {category.tools.map(tool => (
                      <button
                        key={tool.id}
                        onClick={() => handleToolClick(tool.id)}
                        className={`w-full px-2 py-1.5 flex items-center gap-2 text-left text-xs transition-colors ${
                          activeTool === tool.id
                            ? 'bg-primary/20 text-primary'
                            : 'hover:bg-secondary text-foreground'
                        }`}
                      >
                        <ToolIcon tool={tool} className="w-3.5 h-3.5" />
                        <span className="truncate">{tool.label}</span>
                        {tool.shortcut && !isMobile && (
                          <span className="ml-auto text-[10px] text-muted-foreground bg-secondary px-1 py-0.5 rounded">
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

      <div className={`w-px ${dividerHeight} bg-border/50`} />

      {/* Color Picker - Popover on mobile */}
      {isMobile ? (
        <Popover>
          <PopoverTrigger asChild>
            <button
              className={`${buttonPadding} rounded-md hover:bg-secondary transition-all`}
              title="Color"
            >
              <div 
                className="w-4 h-4 rounded-full border-2 border-foreground/30"
                style={{ backgroundColor: drawingColor }}
              />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2" align="center" side="bottom">
            <div className="grid grid-cols-4 gap-1.5">
              {DRAWING_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => setDrawingColor(color)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    drawingColor === color 
                      ? 'border-foreground scale-110 shadow-md' 
                      : 'border-transparent hover:border-foreground/30'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      ) : (
        <div className="flex items-center gap-0.5">
          {DRAWING_COLORS.slice(0, 6).map(color => (
            <button
              key={color}
              onClick={() => setDrawingColor(color)}
              className={`w-4 h-4 rounded-full border-2 transition-all hover:scale-110 ${
                drawingColor === color 
                  ? 'border-foreground scale-110 shadow-md' 
                  : 'border-transparent hover:border-foreground/30'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}

      <div className={`w-px ${dividerHeight} bg-border/50`} />

      {/* Lock Mode Toggle */}
      {onToggleLock && (
        <button
          onClick={onToggleLock}
          className={`${buttonPadding} rounded-md transition-all ${
            isLocked
              ? 'bg-warning/20 text-warning border border-warning/30'
              : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
          }`}
          title={isLocked ? 'Unlock Drawing Mode' : 'Lock Drawing Mode'}
        >
          {isLocked ? <Lock className={iconSize} /> : <Unlock className={iconSize} />}
        </button>
      )}

      {/* Actions */}
      <button
        onClick={onUndo}
        disabled={!hasDrawings}
        className={`${buttonPadding} rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all`}
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className={iconSize} />
      </button>

      <button
        onClick={onClearAll}
        disabled={!hasDrawings}
        className={`${buttonPadding} rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive disabled:opacity-40 disabled:cursor-not-allowed transition-all`}
        title="Clear All"
      >
        <Trash2 className={iconSize} />
      </button>
    </div>
  );
};

export default ChartDrawingTools;
