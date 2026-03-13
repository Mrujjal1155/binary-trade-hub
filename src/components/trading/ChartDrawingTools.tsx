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
  Palette,
  Magnet,
  Triangle,
  Hash,
  MoveHorizontal,
  MoveVertical,
  Maximize2,
  GitBranch,
  Waves,
  BarChart3,
  Spline,
  Compass,
  Columns,
  Rows,
  PanelTop,
  Grid3x3,
  Fan,
  Crosshair,
  CalendarRange,
  TrendingDown,
  Waypoints,
  Diamond,
  Activity,
  LineChart,
  Scaling,
  Timer,
} from 'lucide-react';
import { DrawingTool } from '@/hooks/useChartDrawings';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useIsMobile } from '@/hooks/use-mobile';
import { ScrollArea } from '@/components/ui/scroll-area';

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
  magnetEnabled?: boolean;
  onToggleMagnet?: () => void;
}

const DRAWING_COLORS = [
  '#fbbf24', '#22c55e', '#ef4444', '#3b82f6',
  '#8b5cf6', '#f97316', '#06b6d4', '#ffffff',
];

const TOOL_CATEGORIES = [
  {
    name: 'Lines',
    tools: [
      { id: 'trendline' as DrawingTool, icon: TrendingUp, label: 'Trend Line', shortcut: 'T' },
      { id: 'horizontal' as DrawingTool, icon: Minus, label: 'Horizontal Line', shortcut: 'H' },
      { id: 'vertical' as DrawingTool, icon: MoveVertical, label: 'Vertical Line' },
      { id: 'ray' as DrawingTool, icon: ArrowRight, label: 'Ray' },
      { id: 'extended_line' as DrawingTool, icon: MoveHorizontal, label: 'Extended Line' },
      { id: 'crossline' as DrawingTool, icon: Crosshair, label: 'Cross Line' },
      { id: 'trend_angle' as DrawingTool, icon: Compass, label: 'Trend Angle' },
      { id: 'arrow' as DrawingTool, icon: ArrowRight, label: 'Arrow' },
    ]
  },
  {
    name: 'Channels',
    tools: [
      { id: 'parallel_channel' as DrawingTool, icon: Columns, label: 'Parallel Channel' },
      { id: 'disjoint_channel' as DrawingTool, icon: Rows, label: 'Disjoint Channel' },
      { id: 'flat_top_bottom' as DrawingTool, icon: PanelTop, label: 'Flat Top/Bottom' },
    ]
  },
  {
    name: 'Fibonacci',
    tools: [
      { id: 'fibonacci' as DrawingTool, icon: null, label: 'Fib Retracement', shortcut: 'F' },
      { id: 'fibonacci_fan' as DrawingTool, icon: Fan, label: 'Fibonacci Fan' },
      { id: 'fib_extension' as DrawingTool, icon: Scaling, label: 'Fib Extension' },
      { id: 'fib_channel' as DrawingTool, icon: Columns, label: 'Fib Channel' },
      { id: 'fib_timezone' as DrawingTool, icon: Timer, label: 'Fib Timezone' },
    ]
  },
  {
    name: 'Shapes',
    tools: [
      { id: 'rectangle' as DrawingTool, icon: Square, label: 'Rectangle', shortcut: 'R' },
      { id: 'ellipse' as DrawingTool, icon: Circle, label: 'Ellipse' },
      { id: 'triangle' as DrawingTool, icon: Triangle, label: 'Triangle' },
      { id: 'arc' as DrawingTool, icon: Spline, label: 'Arc' },
      { id: 'curve' as DrawingTool, icon: Waves, label: 'Curve' },
    ]
  },
  {
    name: 'Patterns',
    tools: [
      { id: 'pitchfork' as DrawingTool, icon: GitBranch, label: 'Pitchfork' },
      { id: 'andrews_pitchfork' as DrawingTool, icon: GitBranch, label: 'Andrews Pitchfork' },
      { id: 'schiff_pitchfork' as DrawingTool, icon: GitBranch, label: 'Schiff Pitchfork' },
      { id: 'pitchfan' as DrawingTool, icon: Fan, label: 'Pitchfan' },
      { id: 'gann_box' as DrawingTool, icon: Grid3x3, label: 'Gann Box' },
      { id: 'cyclic_lines' as DrawingTool, icon: BarChart3, label: 'Cyclic Lines' },
      { id: 'linear_regression' as DrawingTool, icon: LineChart, label: 'Linear Regression' },
      { id: 'speed_resistance' as DrawingTool, icon: Activity, label: 'Speed Resistance' },
    ]
  },
  {
    name: 'Harmonic',
    tools: [
      { id: 'xabcd_pattern' as DrawingTool, icon: Waypoints, label: 'XABCD Pattern' },
      { id: 'abcd_pattern' as DrawingTool, icon: TrendingDown, label: 'ABCD Pattern' },
      { id: 'cypher_pattern' as DrawingTool, icon: Diamond, label: 'Cypher Pattern' },
      { id: 'head_shoulders' as DrawingTool, icon: Activity, label: 'Head & Shoulders' },
      { id: 'elliott_wave' as DrawingTool, icon: Waves, label: 'Elliott Wave' },
    ]
  },
  {
    name: 'Ranges',
    tools: [
      { id: 'price_range' as DrawingTool, icon: Maximize2, label: 'Price Range' },
      { id: 'date_range' as DrawingTool, icon: CalendarRange, label: 'Date Range' },
      { id: 'date_price_range' as DrawingTool, icon: Hash, label: 'Date & Price Range' },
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

function ToolIcon({ tool, className }: { tool: typeof TOOL_CATEGORIES[0]['tools'][0], className?: string }) {
  if (tool.id === 'fibonacci') return <FibonacciIcon className={className} />;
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
  magnetEnabled = false,
  onToggleMagnet,
}) => {
  const isMobile = useIsMobile();
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  const handleToolClick = (toolId: DrawingTool) => {
    setActiveTool(toolId);
    setOpenCategory(null);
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

      {/* Tool Categories */}
      <div className="flex items-center gap-0.5">
        {TOOL_CATEGORIES.map(category => (
          <div key={category.name}>
            <Popover 
              open={openCategory === category.name}
              onOpenChange={(open) => setOpenCategory(open ? category.name : null)}
            >
              <PopoverTrigger asChild>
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
              </PopoverTrigger>
              <PopoverContent 
                className="w-auto min-w-[160px] p-1 bg-card border-border z-[9999]" 
                align="start" 
                side="bottom" 
                sideOffset={6}
              >
                <ScrollArea className="max-h-[300px]">
                  {category.tools.map(tool => (
                    <button
                      key={tool.id}
                      onClick={() => handleToolClick(tool.id)}
                      className={`w-full px-2.5 py-2 flex items-center gap-2 text-left text-xs rounded-md transition-colors ${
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
                </ScrollArea>
              </PopoverContent>
            </Popover>
          </div>
        ))}
      </div>

      <div className={`w-px ${dividerHeight} bg-border/50`} />

      {/* Color Picker */}
      {isMobile ? (
        <Popover>
          <PopoverTrigger asChild>
            <button className={`${buttonPadding} rounded-md hover:bg-secondary transition-all`} title="Color">
              <div className="w-4 h-4 rounded-full border-2 border-foreground/30" style={{ backgroundColor: drawingColor }} />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2 z-[9999]" align="center" side="bottom">
            <div className="grid grid-cols-4 gap-1.5">
              {DRAWING_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => setDrawingColor(color)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    drawingColor === color ? 'border-foreground scale-110 shadow-md' : 'border-transparent hover:border-foreground/30'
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
                drawingColor === color ? 'border-foreground scale-110 shadow-md' : 'border-transparent hover:border-foreground/30'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}

      <div className={`w-px ${dividerHeight} bg-border/50`} />

      {/* Magnet / Snap to OHLC */}
      {onToggleMagnet && (
        <button
          onClick={onToggleMagnet}
          className={`${buttonPadding} rounded-md transition-all ${
            magnetEnabled ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
          }`}
          title={magnetEnabled ? 'Magnet ON (snap to OHLC)' : 'Magnet OFF'}
        >
          <Magnet className={iconSize} />
        </button>
      )}

      {/* Lock Mode Toggle */}
      {onToggleLock && (
        <button
          onClick={onToggleLock}
          className={`${buttonPadding} rounded-md transition-all ${
            isLocked ? 'bg-warning/20 text-warning border border-warning/30' : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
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
