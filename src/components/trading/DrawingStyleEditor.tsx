import React from 'react';
import { Trash2, Copy, X } from 'lucide-react';
import { Drawing } from '@/hooks/useChartDrawings';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const COLORS = [
  '#fbbf24', '#22c55e', '#ef4444', '#3b82f6',
  '#8b5cf6', '#f97316', '#06b6d4', '#ec4899', '#ffffff',
];

const LINE_STYLES = [
  { value: 'solid', label: 'Solid', dashArray: '' },
  { value: 'dashed', label: 'Dashed', dashArray: '6 4' },
  { value: 'dotted', label: 'Dotted', dashArray: '2 2' },
];

interface DrawingStyleEditorProps {
  drawing: Drawing;
  onUpdate: (id: string, updates: Partial<Drawing>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onClose: () => void;
}

const DrawingStyleEditor: React.FC<DrawingStyleEditorProps> = ({
  drawing,
  onUpdate,
  onDelete,
  onDuplicate,
  onClose,
}) => {
  return (
    <div className="flex items-center gap-1.5 p-1.5 bg-card/95 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg">
      {/* Color */}
      <Popover>
        <PopoverTrigger asChild>
          <button className="w-6 h-6 rounded-full border-2 border-foreground/20 flex-shrink-0" style={{ backgroundColor: drawing.color }} />
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2 z-[9999]" side="top" sideOffset={6}>
          <div className="grid grid-cols-5 gap-1.5">
            {COLORS.map(color => (
              <button
                key={color}
                onClick={() => onUpdate(drawing.id, { color })}
                className={`w-6 h-6 rounded-full border-2 transition-all ${
                  drawing.color === color ? 'border-foreground scale-110' : 'border-transparent hover:border-foreground/30'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Line Width */}
      <div className="w-16">
        <Slider
          value={[drawing.strokeWidth]}
          onValueChange={([v]) => onUpdate(drawing.id, { strokeWidth: v })}
          min={1}
          max={5}
          step={1}
        />
      </div>

      {/* Line Style Preview (visual-only indicator) */}
      <div className="flex gap-0.5">
        {LINE_STYLES.map(style => (
          <button
            key={style.value}
            onClick={() => {
              // Store line style info in drawing text field (hack but works)
              onUpdate(drawing.id, { text: `__style:${style.value}` });
            }}
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-secondary"
            title={style.label}
          >
            <svg width="16" height="2">
              <line x1="0" y1="1" x2="16" y2="1" stroke="currentColor" strokeWidth="1.5" strokeDasharray={style.dashArray} />
            </svg>
          </button>
        ))}
      </div>

      {/* Duplicate */}
      <button
        onClick={() => { onDuplicate(drawing.id); onClose(); }}
        className="p-1 rounded hover:bg-primary/20 text-muted-foreground hover:text-primary transition-colors"
        title="Duplicate"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>

      {/* Delete */}
      <button
        onClick={() => { onDelete(drawing.id); onClose(); }}
        className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {/* Close */}
      <button onClick={onClose} className="p-1 rounded hover:bg-secondary text-muted-foreground">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default DrawingStyleEditor;
