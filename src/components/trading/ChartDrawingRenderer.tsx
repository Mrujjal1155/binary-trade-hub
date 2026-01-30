import React from 'react';
import { Drawing, DrawingPoint } from '@/hooks/useChartDrawings';

interface ChartDrawingRendererProps {
  drawings: Drawing[];
  activeDrawing: Drawing | null;
  selectedDrawingId: string | null;
  chartWidth: number;
  chartHeight: number;
  onSelectDrawing: (id: string | null) => void;
  onDeleteDrawing: (id: string) => void;
}

// Fibonacci levels
const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

const ChartDrawingRenderer: React.FC<ChartDrawingRendererProps> = ({
  drawings,
  activeDrawing,
  selectedDrawingId,
  chartWidth,
  chartHeight,
  onSelectDrawing,
  onDeleteDrawing,
}) => {
  const renderDrawing = (drawing: Drawing, isActive: boolean = false) => {
    const { id, type, points, color, strokeWidth, text } = drawing;
    const isSelected = selectedDrawingId === id;
    const opacity = isActive ? 0.7 : 1;
    const effectiveStrokeWidth = isSelected ? strokeWidth + 1 : strokeWidth;
    
    if (points.length < 1) return null;
    
    const p1 = points[0];
    const p2 = points.length > 1 ? points[1] : p1;
    
    switch (type) {
      case 'trendline':
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              opacity={opacity}
            />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={1} />
                <circle cx={p2.x} cy={p2.y} r={5} fill={color} stroke="white" strokeWidth={1} />
              </>
            )}
          </g>
        );
        
      case 'horizontal':
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <line
              x1={0}
              y1={p1.y}
              x2={chartWidth}
              y2={p1.y}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              strokeDasharray="6 3"
              opacity={opacity}
            />
            {p1.price && (
              <g>
                <rect
                  x={chartWidth - 60}
                  y={p1.y - 10}
                  width={58}
                  height={20}
                  fill={color}
                  rx={3}
                />
                <text
                  x={chartWidth - 31}
                  y={p1.y + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fill="white"
                  fontFamily="monospace"
                >
                  {p1.price >= 1000 ? p1.price.toFixed(2) : p1.price.toFixed(4)}
                </text>
              </g>
            )}
          </g>
        );
        
      case 'vertical':
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <line
              x1={p1.x}
              y1={0}
              x2={p1.x}
              y2={chartHeight}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              strokeDasharray="6 3"
              opacity={opacity}
            />
          </g>
        );
        
      case 'ray':
        // Extend line from p1 through p2 to edge of chart
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const extendedX = dx !== 0 ? (dx > 0 ? chartWidth : 0) : p2.x;
        const extendedY = dx !== 0 ? p1.y + (dy / dx) * (extendedX - p1.x) : (dy > 0 ? chartHeight : 0);
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={extendedX}
              y2={Math.max(0, Math.min(chartHeight, extendedY))}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              opacity={opacity}
            />
            {isSelected && (
              <circle cx={p1.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={1} />
            )}
          </g>
        );
        
      case 'fibonacci':
        const fibTop = Math.min(p1.y, p2.y);
        const fibBottom = Math.max(p1.y, p2.y);
        const fibHeight = fibBottom - fibTop;
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            {FIB_LEVELS.map((level, i) => {
              const y = fibTop + fibHeight * level;
              return (
                <g key={level}>
                  <line
                    x1={Math.min(p1.x, p2.x)}
                    y1={y}
                    x2={Math.max(p1.x, p2.x)}
                    y2={y}
                    stroke={color}
                    strokeWidth={level === 0 || level === 1 ? effectiveStrokeWidth : 1}
                    strokeDasharray={level === 0.5 ? "4 2" : undefined}
                    opacity={opacity}
                  />
                  <text
                    x={Math.min(p1.x, p2.x) + 5}
                    y={y - 3}
                    fontSize="9"
                    fill={color}
                    opacity={0.9}
                  >
                    {(level * 100).toFixed(1)}%
                  </text>
                </g>
              );
            })}
            {/* Connecting lines */}
            <line
              x1={Math.min(p1.x, p2.x)}
              y1={fibTop}
              x2={Math.min(p1.x, p2.x)}
              y2={fibBottom}
              stroke={color}
              strokeWidth={1}
              opacity={0.5}
            />
            <line
              x1={Math.max(p1.x, p2.x)}
              y1={fibTop}
              x2={Math.max(p1.x, p2.x)}
              y2={fibBottom}
              stroke={color}
              strokeWidth={1}
              opacity={0.5}
            />
          </g>
        );
        
      case 'rectangle':
        const rectX = Math.min(p1.x, p2.x);
        const rectY = Math.min(p1.y, p2.y);
        const rectW = Math.abs(p2.x - p1.x);
        const rectH = Math.abs(p2.y - p1.y);
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <rect
              x={rectX}
              y={rectY}
              width={rectW}
              height={rectH}
              fill={color}
              fillOpacity={0.1}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              opacity={opacity}
            />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={4} fill={color} stroke="white" strokeWidth={1} />
                <circle cx={p2.x} cy={p2.y} r={4} fill={color} stroke="white" strokeWidth={1} />
                <circle cx={p1.x} cy={p2.y} r={4} fill={color} stroke="white" strokeWidth={1} />
                <circle cx={p2.x} cy={p1.y} r={4} fill={color} stroke="white" strokeWidth={1} />
              </>
            )}
          </g>
        );
        
      case 'ellipse':
        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        const rx = Math.abs(p2.x - p1.x) / 2;
        const ry = Math.abs(p2.y - p1.y) / 2;
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill={color}
              fillOpacity={0.1}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              opacity={opacity}
            />
          </g>
        );
        
      case 'arrow':
        // Arrow with head
        const arrowLength = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const headLength = Math.min(15, arrowLength * 0.3);
        const headAngle = Math.PI / 6;
        
        const headX1 = p2.x - headLength * Math.cos(angle - headAngle);
        const headY1 = p2.y - headLength * Math.sin(angle - headAngle);
        const headX2 = p2.x - headLength * Math.cos(angle + headAngle);
        const headY2 = p2.y - headLength * Math.sin(angle + headAngle);
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              opacity={opacity}
            />
            <polygon
              points={`${p2.x},${p2.y} ${headX1},${headY1} ${headX2},${headY2}`}
              fill={color}
              opacity={opacity}
            />
          </g>
        );
        
      case 'text':
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <rect
              x={p1.x - 2}
              y={p1.y - 14}
              width={(text?.length || 4) * 8 + 8}
              height={20}
              fill="rgba(0,0,0,0.7)"
              rx={3}
            />
            <text
              x={p1.x + 2}
              y={p1.y}
              fontSize="12"
              fill={color}
              fontWeight="500"
            >
              {text || 'Note'}
            </text>
            {isSelected && (
              <rect
                x={p1.x - 4}
                y={p1.y - 16}
                width={(text?.length || 4) * 8 + 12}
                height={24}
                fill="none"
                stroke={color}
                strokeWidth={1}
                strokeDasharray="3 2"
              />
            )}
          </g>
        );
        
      case 'measure':
        const measureDist = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2).toFixed(0);
        const priceDiff = p1.price && p2.price 
          ? ((p2.price - p1.price) / p1.price * 100).toFixed(2) 
          : '0';
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              strokeDasharray="4 2"
              opacity={opacity}
            />
            <circle cx={p1.x} cy={p1.y} r={4} fill={color} />
            <circle cx={p2.x} cy={p2.y} r={4} fill={color} />
            {/* Measurement label */}
            <g>
              <rect
                x={(p1.x + p2.x) / 2 - 30}
                y={(p1.y + p2.y) / 2 - 22}
                width={60}
                height={20}
                fill="rgba(0,0,0,0.8)"
                rx={3}
              />
              <text
                x={(p1.x + p2.x) / 2}
                y={(p1.y + p2.y) / 2 - 8}
                textAnchor="middle"
                fontSize="10"
                fill={color}
                fontWeight="500"
              >
                {priceDiff}%
              </text>
            </g>
          </g>
        );
        
      default:
        return null;
    }
  };

  return (
    <g className="chart-drawings">
      {/* Completed drawings */}
      {drawings.map(drawing => renderDrawing(drawing))}
      
      {/* Active drawing being created */}
      {activeDrawing && renderDrawing(activeDrawing, true)}
    </g>
  );
};

export default ChartDrawingRenderer;
