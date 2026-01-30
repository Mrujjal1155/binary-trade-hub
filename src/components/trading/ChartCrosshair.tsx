import React from 'react';

interface ChartCrosshairProps {
  x: number;
  y: number;
  chartWidth: number;
  chartHeight: number;
  price: number;
  time: string;
  visible: boolean;
  color?: string;
}

const ChartCrosshair: React.FC<ChartCrosshairProps> = ({
  x,
  y,
  chartWidth,
  chartHeight,
  price,
  time,
  visible,
  color = '#6366f1',
}) => {
  if (!visible) return null;

  const formatPrice = (p: number) => {
    return p >= 1000 ? p.toFixed(2) : p.toFixed(5);
  };

  return (
    <g className="crosshair-group">
      {/* Horizontal Line */}
      <line
        x1={0}
        y1={y}
        x2={chartWidth}
        y2={y}
        stroke={color}
        strokeWidth="1"
        strokeDasharray="4 2"
        opacity="0.6"
      />

      {/* Vertical Line */}
      <line
        x1={x}
        y1={0}
        x2={x}
        y2={chartHeight}
        stroke={color}
        strokeWidth="1"
        strokeDasharray="4 2"
        opacity="0.6"
      />

      {/* Center Circle */}
      <circle
        cx={x}
        cy={y}
        r="4"
        fill={color}
        opacity="0.8"
      />
      <circle
        cx={x}
        cy={y}
        r="6"
        fill="none"
        stroke={color}
        strokeWidth="1"
        opacity="0.5"
      />

      {/* Price Label (Right Side) */}
      <g>
        <rect
          x={chartWidth - 68}
          y={y - 10}
          width={66}
          height={20}
          fill={color}
          rx="3"
        />
        <text
          x={chartWidth - 35}
          y={y + 4}
          textAnchor="middle"
          fontSize="10"
          fill="white"
          fontFamily="monospace"
          fontWeight="500"
        >
          {formatPrice(price)}
        </text>
      </g>

      {/* Time Label (Bottom) */}
      <g>
        <rect
          x={x - 30}
          y={chartHeight - 18}
          width={60}
          height={16}
          fill={color}
          rx="3"
        />
        <text
          x={x}
          y={chartHeight - 6}
          textAnchor="middle"
          fontSize="9"
          fill="white"
          fontFamily="monospace"
          fontWeight="500"
        >
          {time}
        </text>
      </g>
    </g>
  );
};

export default ChartCrosshair;
