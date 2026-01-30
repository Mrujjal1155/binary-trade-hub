import React from 'react';
import { Trade } from '@/contexts/TradingContext';

interface ActiveTradeMarkerProps {
  trade: Trade;
  entryY: number;
  candleX: number; // X position of the entry candle
  chartWidth: number;
  chartHeight: number;
  displayPrice: number;
  currentTime: number;
  index?: number; // For stacking multiple trades
}

const ActiveTradeMarker: React.FC<ActiveTradeMarkerProps> = ({
  trade,
  entryY,
  candleX,
  chartWidth,
  chartHeight,
  displayPrice,
  currentTime,
  index = 0,
}) => {
  const isCall = trade.direction === 'call';
  const tradeColor = isCall ? '#22c55e' : '#ef4444';
  const glowColor = isCall ? 'rgba(34, 197, 94, 0.4)' : 'rgba(239, 68, 68, 0.4)';
  
  // Calculate time remaining
  const createdAt = new Date(trade.created_at).getTime();
  const expiryAt = createdAt + trade.expiry_time * 1000;
  const remainingMs = Math.max(0, expiryAt - currentTime);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  
  // Calculate P/L
  const priceDiff = displayPrice - trade.entry_price;
  const isWinning = isCall ? priceDiff > 0 : priceDiff < 0;
  const potentialProfit = isWinning ? trade.amount * 0.9 : -trade.amount;
  const plDisplay = potentialProfit >= 0 ? `+$${potentialProfit.toFixed(0)}` : `-$${Math.abs(potentialProfit).toFixed(0)}`;
  
  // Arrow position - attach to the candle position, offset for stacking
  const arrowX = Math.min(Math.max(candleX, 60), chartWidth - 100);
  const stackOffset = index * 45; // Vertical offset for multiple trades
  
  // Arrow pointing direction
  const arrowSize = 18;
  const arrowTip = isCall 
    ? entryY - arrowSize - 8 - stackOffset
    : entryY + arrowSize + 8 + stackOffset;
  
  // Clamp arrow position within chart bounds
  const clampedArrowTip = Math.max(30, Math.min(chartHeight - 30, arrowTip));
  const arrowBase = isCall ? clampedArrowTip + arrowSize : clampedArrowTip - arrowSize;
  
  // Label position
  const labelY = isCall ? clampedArrowTip - 25 : clampedArrowTip + 25;
  const clampedLabelY = Math.max(20, Math.min(chartHeight - 40, labelY));
  
  return (
    <g className="active-trade-marker">
      {/* SVG Definitions for gradients and filters */}
      <defs>
        {/* Glow filter */}
        <filter id={`arrowGlow-${trade.id}`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        
        {/* Arrow gradient */}
        <linearGradient id={`arrowGrad-${trade.id}`} x1="0%" y1={isCall ? "100%" : "0%"} x2="0%" y2={isCall ? "0%" : "100%"}>
          <stop offset="0%" stopColor={tradeColor} stopOpacity="1" />
          <stop offset="100%" stopColor={isCall ? '#16a34a' : '#dc2626'} stopOpacity="0.8" />
        </linearGradient>
      </defs>
      
      {/* Entry Price Horizontal Line - Subtle */}
      <line
        x1={arrowX - 30}
        y1={entryY}
        x2={arrowX + 30}
        y2={entryY}
        stroke={tradeColor}
        strokeWidth="1"
        strokeDasharray="3 2"
        opacity="0.5"
      />
      
      {/* Connection line from entry to arrow */}
      <line
        x1={arrowX}
        y1={entryY}
        x2={arrowX}
        y2={arrowBase}
        stroke={tradeColor}
        strokeWidth="1.5"
        strokeDasharray="2 2"
        opacity="0.6"
      />
      
      {/* Pulsing ring at entry point */}
      <circle
        cx={arrowX}
        cy={entryY}
        r="4"
        fill={tradeColor}
      />
      <circle
        cx={arrowX}
        cy={entryY}
        r="4"
        fill="none"
        stroke={tradeColor}
        strokeWidth="2"
        opacity="0.7"
      >
        <animate
          attributeName="r"
          values="4;12;4"
          dur="1.5s"
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0.7;0;0.7"
          dur="1.5s"
          repeatCount="indefinite"
        />
      </circle>
      
      {/* Main Directional Arrow */}
      <g filter={`url(#arrowGlow-${trade.id})`}>
        {/* Arrow body */}
        <path
          d={isCall 
            ? `M${arrowX},${clampedArrowTip} 
               L${arrowX - 10},${clampedArrowTip + 12} 
               L${arrowX - 4},${clampedArrowTip + 12} 
               L${arrowX - 4},${arrowBase} 
               L${arrowX + 4},${arrowBase} 
               L${arrowX + 4},${clampedArrowTip + 12} 
               L${arrowX + 10},${clampedArrowTip + 12} Z`
            : `M${arrowX},${clampedArrowTip} 
               L${arrowX - 10},${clampedArrowTip - 12} 
               L${arrowX - 4},${clampedArrowTip - 12} 
               L${arrowX - 4},${arrowBase} 
               L${arrowX + 4},${arrowBase} 
               L${arrowX + 4},${clampedArrowTip - 12} 
               L${arrowX + 10},${clampedArrowTip - 12} Z`
          }
          fill={`url(#arrowGrad-${trade.id})`}
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1"
        />
        
        {/* Arrow shine effect */}
        <path
          d={isCall 
            ? `M${arrowX - 2},${clampedArrowTip + 6} L${arrowX - 2},${arrowBase - 2}`
            : `M${arrowX - 2},${clampedArrowTip - 6} L${arrowX - 2},${arrowBase + 2}`
          }
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      
      {/* Animated timer dots around arrow */}
      <g opacity="0.8">
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={arrowX + Math.cos((i * 120 + Date.now() / 20) * Math.PI / 180) * 16}
            cy={(isCall ? clampedArrowTip + 8 : clampedArrowTip - 8) + Math.sin((i * 120 + Date.now() / 20) * Math.PI / 180) * 8}
            r="2"
            fill={tradeColor}
          >
            <animate
              attributeName="opacity"
              values="0.8;0.2;0.8"
              dur={`${0.8 + i * 0.2}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </g>
      
      {/* Compact Label - Glassmorphism style */}
      <g>
        {/* Label background */}
        <rect
          x={arrowX - 38}
          y={clampedLabelY - 11}
          width="76"
          height="42"
          rx="6"
          fill="rgba(10, 10, 20, 0.85)"
          stroke={glowColor}
          strokeWidth="1"
        />
        
        {/* Direction badge */}
        <rect
          x={arrowX - 34}
          y={clampedLabelY - 7}
          width="32"
          height="14"
          rx="3"
          fill={tradeColor}
          opacity="0.9"
        />
        <text
          x={arrowX - 18}
          y={clampedLabelY + 4}
          fontSize="8"
          fill="white"
          fontWeight="bold"
          textAnchor="middle"
        >
          {isCall ? '▲ UP' : '▼ DN'}
        </text>
        
        {/* Timer display */}
        <text
          x={arrowX + 18}
          y={clampedLabelY + 4}
          fontSize="9"
          fill="#9ca3af"
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="middle"
        >
          {timeDisplay}
        </text>
        
        {/* Amount */}
        <text
          x={arrowX - 18}
          y={clampedLabelY + 20}
          fontSize="10"
          fill="white"
          fontWeight="600"
          fontFamily="monospace"
          textAnchor="middle"
        >
          ${trade.amount.toFixed(0)}
        </text>
        
        {/* P/L indicator */}
        <text
          x={arrowX + 18}
          y={clampedLabelY + 20}
          fontSize="10"
          fill={isWinning ? '#22c55e' : '#ef4444'}
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="middle"
        >
          {plDisplay}
        </text>
        
        {/* Bottom indicator bar */}
        <rect
          x={arrowX - 30}
          y={clampedLabelY + 26}
          width="60"
          height="2"
          rx="1"
          fill={isWinning ? '#22c55e' : '#ef4444'}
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
    </g>
  );
};

export default ActiveTradeMarker;
