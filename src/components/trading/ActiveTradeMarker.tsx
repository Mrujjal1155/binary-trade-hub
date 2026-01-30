import React from 'react';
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
  const isCall = trade.direction === 'call';
  const tradeColor = isCall ? '#22c55e' : '#ef4444';
  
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
  
  return (
    <g className="active-trade-marker">
      {/* Entry Price Line - Simple dashed line */}
      <line
        x1={0}
        y1={entryY}
        x2={chartWidth}
        y2={entryY}
        stroke={tradeColor}
        strokeWidth={isMobile ? 2.5 : 3.5}
        strokeDasharray="10 5"
        opacity="0.9"
      />
      
      {/* Simple Direction Arrow */}
      <polygon
        points={isCall 
          ? `${arrowX},${arrowY} ${arrowX - arrowWidth / 2},${arrowY + arrowSize} ${arrowX + arrowWidth / 2},${arrowY + arrowSize}`
          : `${arrowX},${arrowY} ${arrowX - arrowWidth / 2},${arrowY - arrowSize} ${arrowX + arrowWidth / 2},${arrowY - arrowSize}`
        }
        fill={tradeColor}
        opacity="0.9"
      />
      
      {/* Small entry dot on the line */}
      <circle 
        cx={arrowX} 
        cy={entryY} 
        r={isMobile ? 3 : 4} 
        fill={tradeColor} 
      />
    </g>
  );
};

export default ActiveTradeMarker;
