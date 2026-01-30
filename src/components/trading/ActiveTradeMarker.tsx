import React, { useState, useEffect } from 'react';
import { Trade } from '@/contexts/TradingContext';

interface ActiveTradeMarkerProps {
  trade: Trade;
  entryY: number;
  candleX: number;
  chartWidth: number;
  chartHeight: number;
  displayPrice: number;
  currentTime: number;
  index?: number;
  isMobile?: boolean;
}

const ActiveTradeMarker: React.FC<ActiveTradeMarkerProps> = ({
  trade,
  entryY,
  candleX,
  chartWidth,
  index = 0,
  isMobile = false,
}) => {
  const [remainingTime, setRemainingTime] = useState<number>(0);
  
  // Calculate remaining time until expiry
  useEffect(() => {
    const calculateRemaining = () => {
      const createdAt = new Date(trade.created_at).getTime();
      const expiryAt = createdAt + (trade.expiry_time * 1000);
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((expiryAt - now) / 1000));
      setRemainingTime(remaining);
    };
    
    calculateRemaining();
    const interval = setInterval(calculateRemaining, 100); // Update every 100ms for smooth countdown
    
    return () => clearInterval(interval);
  }, [trade.created_at, trade.expiry_time]);
  
  // Format remaining time
  const formatTime = (seconds: number): string => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `${seconds}s`;
  };
  
  const isCall = trade.direction === 'call';
  
  // Different colors for arrow (cyan/magenta) vs candles (green/red)
  const arrowColor = isCall ? '#00d4ff' : '#ff00d4'; // Cyan for CALL, Magenta for PUT
  const lineColor = isCall ? '#22c55e' : '#ef4444'; // Keep line same as candle direction
  
  // Bigger arrow sizing for better visibility
  const arrowSize = isMobile ? 20 : 28;
  const arrowWidth = isMobile ? 14 : 18;
  
  // Arrow position - directly on the candle
  const arrowX = Math.min(Math.max(candleX, 20), chartWidth - 20);
  const stackOffset = index * (isMobile ? 20 : 24);
  
  // Arrow tip position
  const arrowY = isCall 
    ? entryY - 8 - stackOffset 
    : entryY + 8 + stackOffset;
  
  // Timer badge position - to the right of the arrow
  const timerBadgeX = arrowX + (isMobile ? 25 : 35);
  const timerBadgeY = arrowY + (isCall ? arrowSize / 2 : -arrowSize / 2);
  
  // Calculate timer badge dimensions
  const timerText = formatTime(remainingTime);
  const badgeWidth = isMobile ? 38 : 48;
  const badgeHeight = isMobile ? 16 : 20;
  const fontSize = isMobile ? 10 : 12;
  
  return (
    <g className="active-trade-marker">
      {/* Entry Price Line - Simple dashed line */}
      <line
        x1={0}
        y1={entryY}
        x2={chartWidth}
        y2={entryY}
        stroke={lineColor}
        strokeWidth={isMobile ? 2.5 : 3.5}
        strokeDasharray="10 5"
        opacity="0.9"
      />
      
      {/* Arrow with contrasting outline for visibility */}
      <polygon
        points={isCall 
          ? `${arrowX},${arrowY} ${arrowX - arrowWidth / 2},${arrowY + arrowSize} ${arrowX + arrowWidth / 2},${arrowY + arrowSize}`
          : `${arrowX},${arrowY} ${arrowX - arrowWidth / 2},${arrowY - arrowSize} ${arrowX + arrowWidth / 2},${arrowY - arrowSize}`
        }
        fill={arrowColor}
        stroke="#000"
        strokeWidth={2}
        opacity="1"
        style={{ filter: `drop-shadow(0 0 4px ${arrowColor})` }}
      />
      
      {/* Small entry dot on the line */}
      <circle 
        cx={arrowX} 
        cy={entryY} 
        r={isMobile ? 4 : 5} 
        fill={arrowColor}
        stroke="#000"
        strokeWidth={1.5}
      />
      
      {/* Countdown Timer Badge */}
      {remainingTime > 0 && (
        <g>
          {/* Badge background */}
          <rect
            x={timerBadgeX - badgeWidth / 2}
            y={timerBadgeY - badgeHeight / 2}
            width={badgeWidth}
            height={badgeHeight}
            rx={badgeHeight / 2}
            fill={arrowColor}
            stroke="#000"
            strokeWidth={1}
            opacity="0.95"
            style={{ filter: `drop-shadow(0 0 3px ${arrowColor})` }}
          />
          
          {/* Timer text */}
          <text
            x={timerBadgeX}
            y={timerBadgeY}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#000"
            fontSize={fontSize}
            fontWeight="bold"
            fontFamily="monospace"
          >
            {timerText}
          </text>
        </g>
      )}
    </g>
  );
};

export default ActiveTradeMarker;
