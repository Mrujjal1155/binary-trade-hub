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
  chartHeight,
  displayPrice,
  currentTime,
  index = 0,
  isMobile = false,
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
  
  // Responsive sizing
  const arrowSize = isMobile ? 14 : 18;
  const labelWidth = isMobile ? 60 : 76;
  const labelHeight = isMobile ? 34 : 42;
  const fontSize = {
    badge: isMobile ? 7 : 8,
    timer: isMobile ? 8 : 9,
    amount: isMobile ? 9 : 10,
    pl: isMobile ? 9 : 10,
  };
  
  // Arrow position - attach to the candle position, offset for stacking
  const stackOffset = index * (isMobile ? 35 : 45);
  const arrowX = Math.min(Math.max(candleX, isMobile ? 40 : 60), chartWidth - (isMobile ? 70 : 100));
  
  // Arrow pointing direction
  const arrowTip = isCall 
    ? entryY - arrowSize - 6 - stackOffset
    : entryY + arrowSize + 6 + stackOffset;
  
  // Clamp arrow position within chart bounds
  const clampedArrowTip = Math.max(25, Math.min(chartHeight - 25, arrowTip));
  const arrowBase = isCall ? clampedArrowTip + arrowSize : clampedArrowTip - arrowSize;
  
  // Label position
  const labelY = isCall ? clampedArrowTip - (isMobile ? 20 : 25) : clampedArrowTip + (isMobile ? 20 : 25);
  const clampedLabelY = Math.max(18, Math.min(chartHeight - (isMobile ? 30 : 40), labelY));
  
  return (
    <g className="active-trade-marker">
      {/* SVG Definitions */}
      <defs>
        <filter id={`arrowGlow-${trade.id}`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={`arrowGrad-${trade.id}`} x1="0%" y1={isCall ? "100%" : "0%"} x2="0%" y2={isCall ? "0%" : "100%"}>
          <stop offset="0%" stopColor={tradeColor} stopOpacity="1" />
          <stop offset="100%" stopColor={isCall ? '#16a34a' : '#dc2626'} stopOpacity="0.8" />
        </linearGradient>
      </defs>
      
      {/* Entry Price Line - Extended across full chart */}
      <line
        x1={0}
        y1={entryY}
        x2={chartWidth}
        y2={entryY}
        stroke={tradeColor}
        strokeWidth={isMobile ? 1.5 : 2}
        strokeDasharray="8 4"
        opacity="0.7"
      />
      
      {/* Entry price label on left side */}
      <g>
        <rect
          x={2}
          y={entryY - (isMobile ? 8 : 10)}
          width={isMobile ? 45 : 55}
          height={isMobile ? 16 : 20}
          rx="3"
          fill={tradeColor}
          opacity="0.9"
        />
        <text
          x={isMobile ? 24 : 30}
          y={entryY + (isMobile ? 3 : 4)}
          fontSize={isMobile ? 8 : 10}
          fill="white"
          fontWeight="bold"
          textAnchor="middle"
          fontFamily="monospace"
        >
          ENTRY
        </text>
      </g>
      
      {/* Entry price value on right side */}
      <g>
        <rect
          x={chartWidth - (isMobile ? 52 : 65)}
          y={entryY - (isMobile ? 8 : 10)}
          width={isMobile ? 50 : 63}
          height={isMobile ? 16 : 20}
          rx="3"
          fill="rgba(10, 10, 20, 0.85)"
          stroke={tradeColor}
          strokeWidth="1"
        />
        <text
          x={chartWidth - (isMobile ? 27 : 33)}
          y={entryY + (isMobile ? 3 : 4)}
          fontSize={isMobile ? 8 : 10}
          fill={tradeColor}
          fontWeight="bold"
          textAnchor="middle"
          fontFamily="monospace"
        >
          {trade.entry_price >= 1000 
            ? trade.entry_price.toFixed(2) 
            : trade.entry_price.toFixed(5)}
        </text>
      </g>
      
      {/* Connection line from entry to arrow */}
      <line
        x1={arrowX}
        y1={entryY}
        x2={arrowX}
        y2={arrowBase}
        stroke={tradeColor}
        strokeWidth={isMobile ? 1 : 1.5}
        strokeDasharray="2 2"
        opacity="0.6"
      />
      
      {/* Entry point dot */}
      <circle cx={arrowX} cy={entryY} r={isMobile ? 3 : 4} fill={tradeColor} />
      
      {/* Pulsing ring */}
      <circle
        cx={arrowX}
        cy={entryY}
        r={isMobile ? 3 : 4}
        fill="none"
        stroke={tradeColor}
        strokeWidth="2"
        opacity="0.7"
      >
        <animate attributeName="r" values={isMobile ? "3;10;3" : "4;12;4"} dur="1.5s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.7;0;0.7" dur="1.5s" repeatCount="indefinite" />
      </circle>
      
      {/* Main Directional Arrow */}
      <g filter={`url(#arrowGlow-${trade.id})`}>
        <path
          d={isCall 
            ? `M${arrowX},${clampedArrowTip} 
               L${arrowX - (isMobile ? 7 : 10)},${clampedArrowTip + (isMobile ? 9 : 12)} 
               L${arrowX - 3},${clampedArrowTip + (isMobile ? 9 : 12)} 
               L${arrowX - 3},${arrowBase} 
               L${arrowX + 3},${arrowBase} 
               L${arrowX + 3},${clampedArrowTip + (isMobile ? 9 : 12)} 
               L${arrowX + (isMobile ? 7 : 10)},${clampedArrowTip + (isMobile ? 9 : 12)} Z`
            : `M${arrowX},${clampedArrowTip} 
               L${arrowX - (isMobile ? 7 : 10)},${clampedArrowTip - (isMobile ? 9 : 12)} 
               L${arrowX - 3},${clampedArrowTip - (isMobile ? 9 : 12)} 
               L${arrowX - 3},${arrowBase} 
               L${arrowX + 3},${arrowBase} 
               L${arrowX + 3},${clampedArrowTip - (isMobile ? 9 : 12)} 
               L${arrowX + (isMobile ? 7 : 10)},${clampedArrowTip - (isMobile ? 9 : 12)} Z`
          }
          fill={`url(#arrowGrad-${trade.id})`}
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="1"
        />
        
        {/* Arrow shine */}
        <path
          d={isCall 
            ? `M${arrowX - 1.5},${clampedArrowTip + 5} L${arrowX - 1.5},${arrowBase - 2}`
            : `M${arrowX - 1.5},${clampedArrowTip - 5} L${arrowX - 1.5},${arrowBase + 2}`
          }
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={isMobile ? 1.5 : 2}
          strokeLinecap="round"
        />
      </g>
      
      {/* Animated timer dots */}
      {!isMobile && (
        <g opacity="0.8">
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={arrowX + Math.cos((i * 120) * Math.PI / 180) * 14}
              cy={(isCall ? clampedArrowTip + 6 : clampedArrowTip - 6) + Math.sin((i * 120) * Math.PI / 180) * 7}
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
      )}
      
      {/* Compact Label */}
      <g>
        {/* Label background */}
        <rect
          x={arrowX - labelWidth / 2}
          y={clampedLabelY - labelHeight / 2 + 2}
          width={labelWidth}
          height={labelHeight}
          rx={isMobile ? 4 : 6}
          fill="rgba(10, 10, 20, 0.9)"
          stroke={glowColor}
          strokeWidth="1"
        />
        
        {/* Direction badge */}
        <rect
          x={arrowX - labelWidth / 2 + 3}
          y={clampedLabelY - labelHeight / 2 + 6}
          width={isMobile ? 24 : 32}
          height={isMobile ? 11 : 14}
          rx="3"
          fill={tradeColor}
          opacity="0.9"
        />
        <text
          x={arrowX - labelWidth / 2 + (isMobile ? 15 : 19)}
          y={clampedLabelY - labelHeight / 2 + (isMobile ? 14 : 17)}
          fontSize={fontSize.badge}
          fill="white"
          fontWeight="bold"
          textAnchor="middle"
        >
          {isCall ? '▲ UP' : '▼ DN'}
        </text>
        
        {/* Timer */}
        <text
          x={arrowX + labelWidth / 2 - (isMobile ? 10 : 14)}
          y={clampedLabelY - labelHeight / 2 + (isMobile ? 14 : 17)}
          fontSize={fontSize.timer}
          fill="#9ca3af"
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="middle"
        >
          {timeDisplay}
        </text>
        
        {/* Amount and P/L row */}
        <text
          x={arrowX - (isMobile ? 10 : 14)}
          y={clampedLabelY + (isMobile ? 8 : 10)}
          fontSize={fontSize.amount}
          fill="white"
          fontWeight="600"
          fontFamily="monospace"
          textAnchor="middle"
        >
          ${trade.amount.toFixed(0)}
        </text>
        
        <text
          x={arrowX + (isMobile ? 14 : 18)}
          y={clampedLabelY + (isMobile ? 8 : 10)}
          fontSize={fontSize.pl}
          fill={isWinning ? '#22c55e' : '#ef4444'}
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="middle"
        >
          {plDisplay}
        </text>
        
        {/* Bottom indicator bar */}
        <rect
          x={arrowX - labelWidth / 2 + 6}
          y={clampedLabelY + labelHeight / 2 - (isMobile ? 3 : 4)}
          width={labelWidth - 12}
          height="2"
          rx="1"
          fill={isWinning ? '#22c55e' : '#ef4444'}
          opacity="0.6"
        >
          <animate attributeName="opacity" values="0.6;0.3;0.6" dur="1s" repeatCount="indefinite" />
        </rect>
      </g>
    </g>
  );
};

export default ActiveTradeMarker;
