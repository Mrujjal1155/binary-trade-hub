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
  const glowColor = isCall ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)';
  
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
  const plDisplay = potentialProfit >= 0 ? `+$${potentialProfit.toFixed(2)}` : `-$${Math.abs(potentialProfit).toFixed(2)}`;
  
  // BIGGER Responsive sizing for better visibility
  const arrowSize = isMobile ? 20 : 24;
  const labelWidth = isMobile ? 90 : 110;
  const labelHeight = isMobile ? 55 : 65;
  const fontSize = {
    badge: isMobile ? 10 : 12,
    timer: isMobile ? 11 : 13,
    amount: isMobile ? 14 : 16,
    pl: isMobile ? 14 : 16,
  };
  
  // Arrow position - attach to the candle position, offset for stacking
  const stackOffset = index * (isMobile ? 60 : 70);
  const arrowX = Math.min(Math.max(candleX, isMobile ? 55 : 70), chartWidth - (isMobile ? 55 : 70));
  
  // Arrow pointing direction
  const arrowTip = isCall 
    ? entryY - arrowSize - 8 - stackOffset
    : entryY + arrowSize + 8 + stackOffset;
  
  // Clamp arrow position within chart bounds
  const clampedArrowTip = Math.max(35, Math.min(chartHeight - 35, arrowTip));
  const arrowBase = isCall ? clampedArrowTip + arrowSize : clampedArrowTip - arrowSize;
  
  // Label position - more space from arrow
  const labelY = isCall ? clampedArrowTip - (isMobile ? 32 : 38) : clampedArrowTip + (isMobile ? 32 : 38);
  const clampedLabelY = Math.max(30, Math.min(chartHeight - (isMobile ? 35 : 42), labelY));
  
  return (
    <g className="active-trade-marker">
      {/* SVG Definitions */}
      <defs>
        <filter id={`arrowGlow-${trade.id}`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`lineGlow-${trade.id}`} x="-20%" y="-100%" width="140%" height="300%">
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
      
      {/* Entry Price Line - EXTENDED with glow effect - MUCH THICKER */}
      <g filter={`url(#lineGlow-${trade.id})`}>
        {/* Main thick dashed line */}
        <line
          x1={-20}
          y1={entryY}
          x2={chartWidth + 20}
          y2={entryY}
          stroke={tradeColor}
          strokeWidth={isMobile ? 3 : 4}
          strokeDasharray="12 6"
          opacity="0.9"
        />
        {/* Secondary glow line */}
        <line
          x1={-20}
          y1={entryY}
          x2={chartWidth + 20}
          y2={entryY}
          stroke={tradeColor}
          strokeWidth={isMobile ? 6 : 8}
          strokeDasharray="12 6"
          opacity="0.3"
        />
      </g>
      
      {/* Entry price label on left side - BIGGER */}
      <g>
        <rect
          x={0}
          y={entryY - (isMobile ? 12 : 14)}
          width={isMobile ? 55 : 65}
          height={isMobile ? 24 : 28}
          rx="4"
          fill={tradeColor}
          opacity="0.95"
        />
        <text
          x={isMobile ? 27 : 32}
          y={entryY + (isMobile ? 5 : 6)}
          fontSize={isMobile ? 11 : 13}
          fill="white"
          fontWeight="bold"
          textAnchor="middle"
          fontFamily="monospace"
        >
          ENTRY
        </text>
      </g>
      
      {/* Entry price value on right side - BIGGER */}
      <g>
        <rect
          x={chartWidth - (isMobile ? 62 : 75)}
          y={entryY - (isMobile ? 12 : 14)}
          width={isMobile ? 62 : 75}
          height={isMobile ? 24 : 28}
          rx="4"
          fill="rgba(10, 10, 20, 0.9)"
          stroke={tradeColor}
          strokeWidth="2"
        />
        <text
          x={chartWidth - (isMobile ? 31 : 37)}
          y={entryY + (isMobile ? 5 : 6)}
          fontSize={isMobile ? 10 : 12}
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
        strokeWidth={isMobile ? 2 : 2.5}
        strokeDasharray="4 3"
        opacity="0.7"
      />
      
      {/* Entry point dot - BIGGER */}
      <circle cx={arrowX} cy={entryY} r={isMobile ? 5 : 6} fill={tradeColor} />
      
      {/* Pulsing ring - BIGGER */}
      <circle
        cx={arrowX}
        cy={entryY}
        r={isMobile ? 5 : 6}
        fill="none"
        stroke={tradeColor}
        strokeWidth="3"
        opacity="0.8"
      >
        <animate attributeName="r" values={isMobile ? "5;16;5" : "6;20;6"} dur="1.5s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.8;0;0.8" dur="1.5s" repeatCount="indefinite" />
      </circle>
      
      {/* Main Directional Arrow - BIGGER */}
      <g filter={`url(#arrowGlow-${trade.id})`}>
        <path
          d={isCall 
            ? `M${arrowX},${clampedArrowTip} 
               L${arrowX - (isMobile ? 10 : 14)},${clampedArrowTip + (isMobile ? 13 : 16)} 
               L${arrowX - 4},${clampedArrowTip + (isMobile ? 13 : 16)} 
               L${arrowX - 4},${arrowBase} 
               L${arrowX + 4},${arrowBase} 
               L${arrowX + 4},${clampedArrowTip + (isMobile ? 13 : 16)} 
               L${arrowX + (isMobile ? 10 : 14)},${clampedArrowTip + (isMobile ? 13 : 16)} Z`
            : `M${arrowX},${clampedArrowTip} 
               L${arrowX - (isMobile ? 10 : 14)},${clampedArrowTip - (isMobile ? 13 : 16)} 
               L${arrowX - 4},${clampedArrowTip - (isMobile ? 13 : 16)} 
               L${arrowX - 4},${arrowBase} 
               L${arrowX + 4},${arrowBase} 
               L${arrowX + 4},${clampedArrowTip - (isMobile ? 13 : 16)} 
               L${arrowX + (isMobile ? 10 : 14)},${clampedArrowTip - (isMobile ? 13 : 16)} Z`
          }
          fill={`url(#arrowGrad-${trade.id})`}
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
        />
        
        {/* Arrow shine */}
        <path
          d={isCall 
            ? `M${arrowX - 2},${clampedArrowTip + 7} L${arrowX - 2},${arrowBase - 3}`
            : `M${arrowX - 2},${clampedArrowTip - 7} L${arrowX - 2},${arrowBase + 3}`
          }
          stroke="rgba(255,255,255,0.5)"
          strokeWidth={isMobile ? 2 : 2.5}
          strokeLinecap="round"
        />
      </g>
      
      {/* Animated timer dots */}
      <g opacity="0.9">
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={arrowX + Math.cos((i * 120) * Math.PI / 180) * (isMobile ? 16 : 20)}
            cy={(isCall ? clampedArrowTip + 8 : clampedArrowTip - 8) + Math.sin((i * 120) * Math.PI / 180) * (isMobile ? 9 : 11)}
            r={isMobile ? 2.5 : 3}
            fill={tradeColor}
          >
            <animate
              attributeName="opacity"
              values="0.9;0.2;0.9"
              dur={`${0.8 + i * 0.2}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </g>
      
      {/* BIGGER Compact Label */}
      <g>
        {/* Label background with border */}
        <rect
          x={arrowX - labelWidth / 2}
          y={clampedLabelY - labelHeight / 2}
          width={labelWidth}
          height={labelHeight}
          rx={isMobile ? 6 : 8}
          fill="rgba(10, 10, 20, 0.95)"
          stroke={tradeColor}
          strokeWidth="2"
        />
        
        {/* Mini Chart Icon - Left side */}
        <g transform={`translate(${arrowX - labelWidth / 2 + (isMobile ? 8 : 10)}, ${clampedLabelY - labelHeight / 2 + (isMobile ? 8 : 10)})`}>
          {/* Chart background */}
          <rect
            width={isMobile ? 22 : 28}
            height={isMobile ? 16 : 20}
            rx="3"
            fill="rgba(255,255,255,0.1)"
          />
          {/* Candlestick bars */}
          <rect x={isMobile ? 3 : 4} y={isMobile ? 8 : 10} width={isMobile ? 3 : 4} height={isMobile ? 5 : 6} fill={isCall ? '#22c55e' : '#ef4444'} rx="0.5" />
          <rect x={isMobile ? 8 : 10} y={isMobile ? 4 : 5} width={isMobile ? 3 : 4} height={isMobile ? 9 : 11} fill={isCall ? '#22c55e' : '#ef4444'} rx="0.5" />
          <rect x={isMobile ? 13 : 17} y={isMobile ? 6 : 7} width={isMobile ? 3 : 4} height={isMobile ? 7 : 9} fill={isCall ? '#22c55e' : '#ef4444'} rx="0.5" />
          {/* Trend line */}
          <path
            d={isMobile 
              ? `M3,10 L8,6 L13,8 L18,${isCall ? '3' : '12'}`
              : `M4,12 L10,7 L17,9 L24,${isCall ? '3' : '15'}`
            }
            stroke={tradeColor}
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
          />
          {/* Arrow tip on trend line */}
          <circle 
            cx={isMobile ? 18 : 24} 
            cy={isMobile ? (isCall ? 3 : 12) : (isCall ? 3 : 15)} 
            r={isMobile ? 2 : 2.5} 
            fill={tradeColor}
          />
        </g>
        
        {/* Direction badge - next to chart */}
        <rect
          x={arrowX - labelWidth / 2 + (isMobile ? 34 : 44)}
          y={clampedLabelY - labelHeight / 2 + 6}
          width={isMobile ? 28 : 34}
          height={isMobile ? 16 : 20}
          rx="4"
          fill={tradeColor}
        />
        <text
          x={arrowX - labelWidth / 2 + (isMobile ? 48 : 61)}
          y={clampedLabelY - labelHeight / 2 + (isMobile ? 18 : 21)}
          fontSize={fontSize.badge}
          fill="white"
          fontWeight="bold"
          textAnchor="middle"
        >
          {isCall ? '▲' : '▼'}
        </text>
        
        {/* Timer - Right side */}
        <text
          x={arrowX + labelWidth / 2 - (isMobile ? 14 : 18)}
          y={clampedLabelY - labelHeight / 2 + (isMobile ? 18 : 21)}
          fontSize={fontSize.timer}
          fill="#9ca3af"
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="middle"
        >
          {timeDisplay}
        </text>
        
        {/* Trade Amount - BIG & CENTERED */}
        <text
          x={arrowX}
          y={clampedLabelY + (isMobile ? 3 : 4)}
          fontSize={fontSize.amount}
          fill="white"
          fontWeight="700"
          fontFamily="monospace"
          textAnchor="middle"
        >
          ${trade.amount.toFixed(2)}
        </text>
        
        {/* P/L Display - BIG at bottom */}
        <text
          x={arrowX}
          y={clampedLabelY + (isMobile ? 20 : 24)}
          fontSize={fontSize.pl}
          fill={isWinning ? '#22c55e' : '#ef4444'}
          fontWeight="bold"
          fontFamily="monospace"
          textAnchor="middle"
        >
          {plDisplay}
        </text>
        
        {/* Bottom indicator bar - wider */}
        <rect
          x={arrowX - labelWidth / 2 + 8}
          y={clampedLabelY + labelHeight / 2 - (isMobile ? 5 : 6)}
          width={labelWidth - 16}
          height="3"
          rx="1.5"
          fill={isWinning ? '#22c55e' : '#ef4444'}
          opacity="0.7"
        >
          <animate attributeName="opacity" values="0.7;0.3;0.7" dur="1s" repeatCount="indefinite" />
        </rect>
      </g>
    </g>
  );
};

export default ActiveTradeMarker;
