import React from 'react';
import { Drawing, DrawingPoint } from '@/hooks/useChartDrawings';

interface ChartDrawingRendererProps {
  drawings: Drawing[];
  activeDrawing: Drawing | null;
  selectedDrawingId: string | null;
  chartWidth: number;
  chartHeight: number;
  chartMin: number;
  chartMax: number;
  onSelectDrawing: (id: string | null) => void;
  onDeleteDrawing: (id: string) => void;
}

// Fibonacci levels with distinct colors
const FIB_LEVELS = [
  { level: 0, label: '0%', color: '#787878' },
  { level: 0.236, label: '23.6%', color: '#f44336' },
  { level: 0.382, label: '38.2%', color: '#ff9800' },
  { level: 0.5, label: '50%', color: '#8bc34a' },
  { level: 0.618, label: '61.8%', color: '#00bcd4' },
  { level: 0.786, label: '78.6%', color: '#2196f3' },
  { level: 1, label: '100%', color: '#787878' },
];

const ChartDrawingRenderer: React.FC<ChartDrawingRendererProps> = ({
  drawings,
  activeDrawing,
  selectedDrawingId,
  chartWidth,
  chartHeight,
  chartMin,
  chartMax,
  onSelectDrawing,
  onDeleteDrawing,
}) => {
  // Convert Y coordinate to price
  const yToPrice = (y: number) => {
    const chartRange = chartMax - chartMin;
    return chartMax - (y / chartHeight) * chartRange;
  };

  // Format price for display
  const formatPrice = (price: number) => {
    if (price >= 10000) return price.toFixed(1);
    if (price >= 1000) return price.toFixed(2);
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(6);
  };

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
            {/* Glow effect for selected */}
            {isSelected && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={color}
                strokeWidth={effectiveStrokeWidth + 4}
                opacity={0.3}
                strokeLinecap="round"
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color}
              strokeWidth={effectiveStrokeWidth}
              opacity={opacity}
              strokeLinecap="round"
            />
            {/* Control points */}
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill={color} stroke="white" strokeWidth={2} className="cursor-move" />
                <circle cx={p2.x} cy={p2.y} r={6} fill={color} stroke="white" strokeWidth={2} className="cursor-move" />
              </>
            )}
          </g>
        );
        
      case 'horizontal':
        const hPrice = yToPrice(p1.y);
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
            {/* Price label on right */}
            <g>
              <rect
                x={chartWidth - 65}
                y={p1.y - 10}
                width={63}
                height={20}
                fill={color}
                rx={3}
              />
              <text
                x={chartWidth - 33}
                y={p1.y + 4}
                textAnchor="middle"
                fontSize="10"
                fill="white"
                fontWeight="600"
                fontFamily="monospace"
              >
                {formatPrice(hPrice)}
              </text>
            </g>
            {isSelected && (
              <circle cx={50} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={2} />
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
            {isSelected && (
              <circle cx={p1.x} cy={chartHeight / 2} r={5} fill={color} stroke="white" strokeWidth={2} />
            )}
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
              <circle cx={p1.x} cy={p1.y} r={6} fill={color} stroke="white" strokeWidth={2} />
            )}
          </g>
        );
        
      case 'fibonacci':
        const fibTop = Math.min(p1.y, p2.y);
        const fibBottom = Math.max(p1.y, p2.y);
        const fibHeight = fibBottom - fibTop;
        const fibLeft = Math.min(p1.x, p2.x);
        const fibRight = Math.max(p1.x, p2.x);
        const fibWidth = fibRight - fibLeft;
        
        // Calculate prices at top and bottom
        const topPrice = yToPrice(fibTop);
        const bottomPrice = yToPrice(fibBottom);
        const priceRange = topPrice - bottomPrice;
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            {/* Background fill for main area */}
            <rect
              x={fibLeft}
              y={fibTop}
              width={fibWidth}
              height={fibHeight}
              fill={color}
              fillOpacity={0.05}
            />
            
            {/* Fibonacci levels */}
            {FIB_LEVELS.map((fib, i) => {
              const y = fibTop + fibHeight * fib.level;
              const levelPrice = topPrice - priceRange * fib.level;
              const isMainLevel = fib.level === 0 || fib.level === 0.5 || fib.level === 0.618 || fib.level === 1;
              
              return (
                <g key={fib.level}>
                  {/* Level line */}
                  <line
                    x1={fibLeft}
                    y1={y}
                    x2={fibRight}
                    y2={y}
                    stroke={fib.color}
                    strokeWidth={isMainLevel ? 1.5 : 1}
                    strokeDasharray={fib.level === 0.5 ? "4 2" : undefined}
                    opacity={opacity}
                  />
                  
                  {/* Level label with percentage and price */}
                  <g>
                    {/* Background for label */}
                    <rect
                      x={fibRight + 5}
                      y={y - 8}
                      width={85}
                      height={16}
                      fill="rgba(0,0,0,0.8)"
                      rx={2}
                    />
                    {/* Percentage */}
                    <text
                      x={fibRight + 10}
                      y={y + 3}
                      fontSize="9"
                      fill={fib.color}
                      fontWeight="600"
                      fontFamily="monospace"
                    >
                      {fib.label}
                    </text>
                    {/* Price */}
                    <text
                      x={fibRight + 45}
                      y={y + 3}
                      fontSize="9"
                      fill="white"
                      fontFamily="monospace"
                    >
                      {formatPrice(levelPrice)}
                    </text>
                  </g>
                  
                  {/* Zone fills between levels */}
                  {i < FIB_LEVELS.length - 1 && (
                    <rect
                      x={fibLeft}
                      y={y}
                      width={fibWidth}
                      height={fibHeight * (FIB_LEVELS[i + 1].level - fib.level)}
                      fill={fib.color}
                      fillOpacity={0.08}
                    />
                  )}
                </g>
              );
            })}
            
            {/* Diagonal trend line */}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={color}
              strokeWidth={1}
              strokeDasharray="3 2"
              opacity={0.5}
            />
            
            {/* Control points */}
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill={color} stroke="white" strokeWidth={2} className="cursor-move" />
                <circle cx={p2.x} cy={p2.y} r={6} fill={color} stroke="white" strokeWidth={2} className="cursor-move" />
              </>
            )}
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
                <circle cx={p1.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={2} />
                <circle cx={p2.x} cy={p2.y} r={5} fill={color} stroke="white" strokeWidth={2} />
                <circle cx={p1.x} cy={p2.y} r={5} fill={color} stroke="white" strokeWidth={2} />
                <circle cx={p2.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={2} />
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
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={2} />
                <circle cx={p2.x} cy={p2.y} r={5} fill={color} stroke="white" strokeWidth={2} />
              </>
            )}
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
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={2} />
                <circle cx={p2.x} cy={p2.y} r={5} fill={color} stroke="white" strokeWidth={2} />
              </>
            )}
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
              fill="rgba(0,0,0,0.8)"
              rx={4}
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
                strokeWidth={2}
                strokeDasharray="3 2"
              />
            )}
          </g>
        );
        
      case 'measure':
        const measurePrice1 = p1.price || yToPrice(p1.y);
        const measurePrice2 = p2.price || yToPrice(p2.y);
        const priceDiff = measurePrice2 - measurePrice1;
        const pctChange = ((priceDiff / measurePrice1) * 100);
        const isPositive = priceDiff >= 0;
        
        return (
          <g key={id} onClick={() => onSelectDrawing(id)} style={{ cursor: 'pointer' }}>
            {/* Connecting line */}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isPositive ? '#22c55e' : '#ef4444'}
              strokeWidth={effectiveStrokeWidth}
              strokeDasharray="4 2"
              opacity={opacity}
            />
            
            {/* Endpoints */}
            <circle cx={p1.x} cy={p1.y} r={5} fill={color} stroke="white" strokeWidth={2} />
            <circle cx={p2.x} cy={p2.y} r={5} fill={isPositive ? '#22c55e' : '#ef4444'} stroke="white" strokeWidth={2} />
            
            {/* Measurement label */}
            <g>
              <rect
                x={(p1.x + p2.x) / 2 - 40}
                y={(p1.y + p2.y) / 2 - 28}
                width={80}
                height={32}
                fill="rgba(0,0,0,0.9)"
                rx={4}
              />
              <text
                x={(p1.x + p2.x) / 2}
                y={(p1.y + p2.y) / 2 - 14}
                textAnchor="middle"
                fontSize="10"
                fill={isPositive ? '#22c55e' : '#ef4444'}
                fontWeight="600"
                fontFamily="monospace"
              >
                {isPositive ? '+' : ''}{pctChange.toFixed(2)}%
              </text>
              <text
                x={(p1.x + p2.x) / 2}
                y={(p1.y + p2.y) / 2 - 1}
                textAnchor="middle"
                fontSize="9"
                fill="white"
                fontFamily="monospace"
              >
                {isPositive ? '+' : ''}{formatPrice(priceDiff)}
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