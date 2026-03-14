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
  Redo2,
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
  onRedo: () => void;
  onClearAll: () => void;
  hasDrawings: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  isLocked?: boolean;
  onToggleLock?: () => void;
  magnetEnabled?: boolean;
  onToggleMagnet?: () => void;
}

const DRAWING_COLORS = [
  '#fbbf24', '#22c55e', '#ef4444', '#3b82f6',
  '#8b5cf6', '#f97316', '#06b6d4', '#ffffff',
];

// All drawing tools in alphabetical order (like the reference UI)
const ALL_DRAWING_TOOLS = [
  { id: 'abcd_pattern' as DrawingTool, icon: TrendingDown, label: 'ABCD Pattern' },
  { id: 'andrews_pitchfork' as DrawingTool, icon: GitBranch, label: 'Andrews Pitchfork' },
  { id: 'arc' as DrawingTool, icon: Spline, label: 'Arc' },
  { id: 'arrow' as DrawingTool, icon: ArrowRight, label: 'Arrow' },
  { id: 'crossline' as DrawingTool, icon: Crosshair, label: 'Cross Line' },
  { id: 'curve' as DrawingTool, icon: Waves, label: 'Curve' },
  { id: 'cyclic_lines' as DrawingTool, icon: BarChart3, label: 'Cyclic Lines' },
  { id: 'cypher_pattern' as DrawingTool, icon: Diamond, label: 'Cypher Pattern' },
  { id: 'date_range' as DrawingTool, icon: CalendarRange, label: 'Date Range' },
  { id: 'date_price_range' as DrawingTool, icon: Hash, label: 'Date and Price Range' },
  { id: 'disjoint_channel' as DrawingTool, icon: Rows, label: 'Disjoint Channel' },
  { id: 'elliott_wave' as DrawingTool, icon: Waves, label: 'Elliott Wave' },
  { id: 'extended_line' as DrawingTool, icon: MoveHorizontal, label: 'Extended Line' },
  { id: 'fib_channel' as DrawingTool, icon: Columns, label: 'Fib Channel' },
  { id: 'fib_extension' as DrawingTool, icon: Scaling, label: 'Fib Extension' },
  { id: 'fib_timezone' as DrawingTool, icon: Timer, label: 'Fib Timezone' },
  { id: 'fibonacci_fan' as DrawingTool, icon: Fan, label: 'Fibonacci Fan' },
  { id: 'fibonacci' as DrawingTool, icon: null, label: 'Fibonacci Retracement' },
  { id: 'flat_top_bottom' as DrawingTool, icon: PanelTop, label: 'Flat Top/Bottom' },
  { id: 'gann_box' as DrawingTool, icon: Grid3x3, label: 'Gann Box' },
  { id: 'head_shoulders' as DrawingTool, icon: Activity, label: 'Head & Shoulders' },
  { id: 'horizontal' as DrawingTool, icon: Minus, label: 'Horizontal Line' },
  { id: 'linear_regression' as DrawingTool, icon: LineChart, label: 'Linear Regression' },
  { id: 'measure' as DrawingTool, icon: Ruler, label: 'Measure' },
  { id: 'parallel_channel' as DrawingTool, icon: Columns, label: 'Parallel Channel' },
  { id: 'pitchfan' as DrawingTool, icon: Fan, label: 'Pitchfan' },
  { id: 'pitchfork' as DrawingTool, icon: GitBranch, label: 'Pitchfork' },
  { id: 'price_range' as DrawingTool, icon: Maximize2, label: 'Price Range' },
  { id: 'ray' as DrawingTool, icon: ArrowRight, label: 'Ray' },
  { id: 'rectangle' as DrawingTool, icon: Square, label: 'Rectangle' },
  { id: 'schiff_pitchfork' as DrawingTool, icon: GitBranch, label: 'Schiff Pitchfork' },
  { id: 'speed_resistance' as DrawingTool, icon: Activity, label: 'Speed Resistance' },
  { id: 'text' as DrawingTool, icon: Type, label: 'Text' },
  { id: 'trend_angle' as DrawingTool, icon: Compass, label: 'Trend Angle' },
  { id: 'trendline' as DrawingTool, icon: TrendingUp, label: 'Trend Line' },
  { id: 'triangle' as DrawingTool, icon: Triangle, label: 'Triangle' },
  { id: 'vertical' as DrawingTool, icon: MoveVertical, label: 'Vertical Line' },
  { id: 'ellipse' as DrawingTool, icon: Circle, label: 'Ellipse' },
  { id: 'xabcd_pattern' as DrawingTool, icon: Waypoints, label: 'XABCD Pattern' },
].sort((a, b) => a.label.localeCompare(b.label));

// Keep categories for toolbar icon reference
const TOOL_CATEGORIES = [
  {
    name: 'Lines',
    tools: ALL_DRAWING_TOOLS.filter(t => ['trendline', 'horizontal', 'vertical', 'ray', 'extended_line', 'crossline', 'trend_angle', 'arrow'].includes(t.id)),
  },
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

type ToolEntry = typeof ALL_DRAWING_TOOLS[0];

function ToolIcon({ tool, className }: { tool: ToolEntry, className?: string }) {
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
  onRedo,
  onClearAll,
  hasDrawings,
  canUndo = false,
  canRedo = false,
  isLocked = false,
  onToggleLock,
  magnetEnabled = false,
  onToggleMagnet,
}) => {
  const isMobile = useIsMobile();
  const [drawingsOpen, setDrawingsOpen] = useState(false);

  const handleToolClick = (toolId: DrawingTool) => {
    setActiveTool(toolId);
    setDrawingsOpen(false);
  };

  const activeToolEntry = ALL_DRAWING_TOOLS.find(t => t.id === activeTool);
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

      {/* Single Drawings dropdown - alphabetical list */}
      <Popover open={drawingsOpen} onOpenChange={setDrawingsOpen}>
        <PopoverTrigger asChild>
          <button
            className={`${buttonPadding} rounded-md transition-all flex items-center gap-1 ${
              activeTool !== 'none'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'hover:bg-secondary text-muted-foreground hover:text-foreground'
            }`}
            title="Drawings"
          >
            {activeToolEntry ? (
              <ToolIcon tool={activeToolEntry} className={iconSize} />
            ) : (
              <TrendingUp className={iconSize} />
            )}
            <ChevronDown className={isMobile ? 'w-2 h-2' : 'w-2.5 h-2.5'} style={{ opacity: 0.6 }} />
          </button>
        </PopoverTrigger>
        <PopoverContent 
          className="w-auto min-w-[200px] p-0 bg-card border-border z-[9999]" 
          align="start" 
          side="bottom" 
          sideOffset={6}
        >
          <div className="px-3 pt-3 pb-1">
            <h3 className="text-sm font-bold text-foreground">Drawings</h3>
            <p className="text-[10px] text-primary font-semibold tracking-wider mt-1">DRAWINGS</p>
          </div>
          <ScrollArea className="h-[350px]">
            <div className="p-1">
              {ALL_DRAWING_TOOLS.map(tool => (
                <button
                  key={tool.id}
                  onClick={() => handleToolClick(tool.id)}
                  className={`w-full px-3 py-2.5 flex items-center justify-between text-left text-sm rounded-md transition-colors ${
                    activeTool === tool.id
                      ? 'bg-primary/20 text-primary'
                      : 'hover:bg-secondary text-foreground'
                  }`}
                >
                  <span>{tool.label}</span>
                  <ChevronDown className="w-3 h-3 -rotate-90 text-muted-foreground" />
                </button>
              ))}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>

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
        disabled={!canUndo}
        className={`${buttonPadding} rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all`}
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className={iconSize} />
      </button>

      <button
        onClick={onRedo}
        disabled={!canRedo}
        className={`${buttonPadding} rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-all`}
        title="Redo (Ctrl+Y)"
      >
        <Redo2 className={iconSize} />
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
