import React from 'react';
import { Trade } from '@/contexts/TradingContext';

interface ActiveTradeMarkerProps {
  trade: Trade;
  entryY: number;
  chartWidth: number;
  chartHeight: number;
  displayPrice: number;
  currentTime: number;
}

const ActiveTradeMarker: React.FC<ActiveTradeMarkerProps> = ({
  trade,
  entryY,
  chartWidth,
  chartHeight,
  displayPrice,
  currentTime,
}) => {
  const isCall = trade.direction === 'call';
  const tradeColor = isCall ? '#22c55e' : '#ef4444';
  const glowColor = isCall ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)';
  
  // Calculate time remaining
  const createdAt = new Date(trade.created_at).getTime();
  const expiryAt = createdAt + trade.expiry_time * 1000;
  const remainingMs = Math.max(0, expiryAt - currentTime);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeDisplay = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  
  // Calculate P/L
  const priceDiff = displayPrice - trade.entry_price;
  const isWinning = isCall ? priceDiff > 0 : priceDiff < 0;
  const potentialProfit = isWinning ? trade.amount * 0.9 : -trade.amount;
  const plDisplay = potentialProfit >= 0 ? `+$${potentialProfit.toFixed(0)}` : `-$${Math.abs(potentialProfit).toFixed(0)}`;
  
  // Marker position - attach to right side of chart, aligned with entry price
  const markerX = chartWidth - 105;
  const clampedY = Math.max(50, Math.min(chartHeight - 50, entryY));
  
  // Card dimensions - compact pill style
  const cardWidth = 95;
  const cardHeight = 58;
  
  return (
    <g className="active-trade-marker">
      {/* Entry Price Line - Subtle dashed line */}
      <line
        x1="0"
        y1={entryY}
        x2={chartWidth - 10}
        y2={entryY}
        stroke={tradeColor}
        strokeWidth="1"
        strokeDasharray="4 3"
        opacity="0.5"
      />
      
      {/* Connection line from entry price to card */}
      {Math.abs(entryY - clampedY) > 5 && (
        <line
          x1={markerX + cardWidth / 2}
          y1={entryY}
          x2={markerX + cardWidth / 2}
          y2={clampedY}
          stroke={tradeColor}
          strokeWidth="1"
          strokeDasharray="2 2"
          opacity="0.4"
        />
      )}
      
      {/* Small entry indicator dot */}
      <circle
        cx={markerX + cardWidth / 2}
        cy={entryY}
        r="3"
        fill={tradeColor}
      />
      
      {/* Pulsing glow effect around the dot */}
      <circle
        cx={markerX + cardWidth / 2}
        cy={entryY}
        r="3"
        fill="none"
        stroke={tradeColor}
        strokeWidth="2"
        opacity="0.6"
      >
        <animate
          attributeName="r"
          values="3;10;3"
          dur="2s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0.6;0;0.6"
          dur="2s"
          repeatCount="indefinite"
        />
      </circle>
      
      {/* Compact Glassmorphism Card */}
      <defs>
        <filter id={`cardGlow-${trade.id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={`cardGradient-${trade.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(15, 15, 25, 0.95)" />
          <stop offset="100%" stopColor="rgba(25, 25, 40, 0.9)" />
        </linearGradient>
      </defs>
      
      {/* Card background with glassmorphism */}
      <rect
        x={markerX}
        y={clampedY - cardHeight / 2}
        width={cardWidth}
        height={cardHeight}
        fill={`url(#cardGradient-${trade.id})`}
        rx="8"
        stroke={tradeColor}
        strokeWidth="1"
        opacity="0.95"
        filter={`url(#cardGlow-${trade.id})`}
      />
      
      {/* Accent border glow */}
      <rect
        x={markerX}
        y={clampedY - cardHeight / 2}
        width={cardWidth}
        height={cardHeight}
        fill="none"
        rx="8"
        stroke={glowColor}
        strokeWidth="4"
        opacity="0.3"
      />
      
      {/* Direction indicator with arrow - Top row */}
      <g>
        {/* Direction pill background */}
        <rect
          x={markerX + 4}
          y={clampedY - cardHeight / 2 + 5}
          width="38"
          height="16"
          fill={tradeColor}
          rx="4"
          opacity="0.9"
        />
        
        {/* Arrow */}
        <path
          d={isCall 
            ? `M${markerX + 12},${clampedY - cardHeight / 2 + 16} L${markerX + 12},${clampedY - cardHeight / 2 + 9} L${markerX + 9},${clampedY - cardHeight / 2 + 12} M${markerX + 12},${clampedY - cardHeight / 2 + 9} L${markerX + 15},${clampedY - cardHeight / 2 + 12}`
            : `M${markerX + 12},${clampedY - cardHeight / 2 + 9} L${markerX + 12},${clampedY - cardHeight / 2 + 16} L${markerX + 9},${clampedY - cardHeight / 2 + 13} M${markerX + 12},${clampedY - cardHeight / 2 + 16} L${markerX + 15},${clampedY - cardHeight / 2 + 13}`
          }
          stroke="white"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        
        {/* Direction text */}
        <text
          x={markerX + 29}
          y={clampedY - cardHeight / 2 + 16}
          fontSize="8"
          fill="white"
          fontWeight="bold"
          textAnchor="middle"
        >
          {isCall ? 'UP' : 'DN'}
        </text>
        
        {/* Timer - aligned right */}
        <text
          x={markerX + cardWidth - 6}
          y={clampedY - cardHeight / 2 + 16}
          fontSize="10"
          fill="#a1a1aa"
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="end"
        >
          {timeDisplay}
        </text>
      </g>
      
      {/* Amount - Middle row */}
      <text
        x={markerX + cardWidth / 2}
        y={clampedY + 2}
        fontSize="12"
        fill="white"
        fontWeight="600"
        textAnchor="middle"
        fontFamily="monospace"
      >
        ${trade.amount.toFixed(0)}
      </text>
      
      {/* P/L - Bottom row with color coding */}
      <text
        x={markerX + cardWidth / 2}
        y={clampedY + cardHeight / 2 - 7}
        fontSize="11"
        fill={isWinning ? '#22c55e' : '#ef4444'}
        fontWeight="bold"
        textAnchor="middle"
        fontFamily="monospace"
      >
        {plDisplay}
      </text>
      
      {/* Subtle winning/losing indicator bar at bottom */}
      <rect
        x={markerX + 8}
        y={clampedY + cardHeight / 2 - 3}
        width={cardWidth - 16}
        height="2"
        fill={isWinning ? '#22c55e' : '#ef4444'}
        rx="1"
        opacity="0.6"
      >
        <animate
          attributeName="opacity"
          values="0.6;0.3;0.6"
          dur="1s"
          repeatCount="indefinite"
        />
      </rect>
    </g>
  );
};

export default ActiveTradeMarker;
