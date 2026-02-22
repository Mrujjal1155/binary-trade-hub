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

const ChartCrosshair = React.forwardRef<SVGGElement, ChartCrosshairProps>(({
  x,
  y,
  chartWidth,
  chartHeight,
  price,
  time,
  visible,
  color = '#6366f1',
}, ref) => {
  if (!visible) return null;

  const formatPrice = (p: number) => {
    return p >= 1000 ? p.toFixed(2) : p.toFixed(5);
  };

  // Clamp values to stay within chart bounds
  const clampedX = Math.max(0, Math.min(x, chartWidth));
  const clampedY = Math.max(0, Math.min(y, chartHeight));

  return (
    <g className="crosshair-group" style={{ pointerEvents: 'none' }}>
      {/* Horizontal Line with gradient fade */}
      <defs>
        <linearGradient id="crosshair-h-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0.1" />
          <stop offset="20%" stopColor={color} stopOpacity="0.5" />
          <stop offset="50%" stopColor={color} stopOpacity="0.7" />
          <stop offset="80%" stopColor={color} stopOpacity="0.5" />
          <stop offset="100%" stopColor={color} stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="crosshair-v-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.1" />
          <stop offset="20%" stopColor={color} stopOpacity="0.5" />
          <stop offset="50%" stopColor={color} stopOpacity="0.7" />
          <stop offset="80%" stopColor={color} stopOpacity="0.5" />
          <stop offset="100%" stopColor={color} stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Horizontal Line */}
      <line
        x1={0}
        y1={clampedY}
        x2={chartWidth - 70}
        y2={clampedY}
        stroke="url(#crosshair-h-gradient)"
        strokeWidth="1"
        strokeDasharray="4 2"
      />

      {/* Vertical Line */}
      <line
        x1={clampedX}
        y1={0}
        x2={clampedX}
        y2={chartHeight - 20}
        stroke="url(#crosshair-v-gradient)"
        strokeWidth="1"
        strokeDasharray="4 2"
      />

      {/* Center Cross - outer glow */}
      <circle
        cx={clampedX}
        cy={clampedY}
        r="8"
        fill="none"
        stroke={color}
        strokeWidth="1"
        opacity="0.2"
      >
        <animate
          attributeName="r"
          values="8;12;8"
          dur="1.5s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0.2;0.05;0.2"
          dur="1.5s"
          repeatCount="indefinite"
        />
      </circle>

      {/* Center Cross - inner circle */}
      <circle
        cx={clampedX}
        cy={clampedY}
        r="5"
        fill={color}
        opacity="0.3"
      />
      <circle
        cx={clampedX}
        cy={clampedY}
        r="3"
        fill={color}
        opacity="0.7"
      />
      <circle
        cx={clampedX}
        cy={clampedY}
        r="1.5"
        fill="white"
        opacity="0.9"
      />

      {/* Price Label (Right Side) */}
      <g>
        <rect
          x={chartWidth - 72}
          y={clampedY - 11}
          width={70}
          height={22}
          fill={color}
          rx="4"
          filter="drop-shadow(0 2px 4px rgba(0,0,0,0.3))"
        />
        <text
          x={chartWidth - 37}
          y={clampedY + 4}
          textAnchor="middle"
          fontSize="10"
          fill="white"
          fontFamily="monospace"
          fontWeight="600"
        >
          {formatPrice(price)}
        </text>
      </g>

      {/* Time Label (Bottom) */}
      {time && (
        <g>
          <rect
            x={clampedX - 32}
            y={chartHeight - 20}
            width={64}
            height={18}
            fill={color}
            rx="4"
            filter="drop-shadow(0 2px 4px rgba(0,0,0,0.3))"
          />
          <text
            x={clampedX}
            y={chartHeight - 7}
            textAnchor="middle"
            fontSize="9"
            fill="white"
            fontFamily="monospace"
            fontWeight="600"
          >
            {time}
          </text>
        </g>
      )}

      {/* Small crosshair lines at center */}
      <line
        x1={clampedX - 10}
        y1={clampedY}
        x2={clampedX - 4}
        y2={clampedY}
        stroke="white"
        strokeWidth="1.5"
        opacity="0.8"
      />
      <line
        x1={clampedX + 4}
        y1={clampedY}
        x2={clampedX + 10}
        y2={clampedY}
        stroke="white"
        strokeWidth="1.5"
        opacity="0.8"
      />
      <line
        x1={clampedX}
        y1={clampedY - 10}
        x2={clampedX}
        y2={clampedY - 4}
        stroke="white"
        strokeWidth="1.5"
        opacity="0.8"
      />
      <line
        x1={clampedX}
        y1={clampedY + 4}
        x2={clampedX}
        y2={clampedY + 10}
        stroke="white"
        strokeWidth="1.5"
        opacity="0.8"
      />
    </g>
  );
});

ChartCrosshair.displayName = 'ChartCrosshair';

export default ChartCrosshair;