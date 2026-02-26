import React, { useState, useEffect, useMemo } from 'react';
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
  profitPercentage?: number; // Market's profit percentage for this asset
}

const ActiveTradeMarker: React.FC<ActiveTradeMarkerProps> = ({
  trade,
  entryY,
  candleX,
  chartWidth,
  displayPrice,
  index = 0,
  isMobile = false,
  profitPercentage = 80,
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
  
  // Calculate real-time profit/loss based on current price
  const { isWinning, profitLossAmount, profitLossPercent } = useMemo(() => {
    const entryPrice = trade.entry_price;
    const currentPrice = displayPrice;
    const isCall = trade.direction === 'call';
    
    // Determine if currently winning
    const priceUp = currentPrice > entryPrice;
    const priceDown = currentPrice < entryPrice;
    const winning = isCall ? priceUp : priceDown;
    
    // Calculate potential profit/loss
    // If winning: profit = amount * profitPercentage
    // If losing: loss = -amount (full loss)
    // If tie: it's a refund scenario (no profit/loss yet)
    const amount = trade.amount;
    
    if (Math.abs(currentPrice - entryPrice) < 0.0001 * entryPrice) {
      // Price too close - potential refund
      return { isWinning: null, profitLossAmount: 0, profitLossPercent: 0 };
    }
    
    if (winning) {
      const profit = amount * (profitPercentage / 100);
      return { isWinning: true, profitLossAmount: profit, profitLossPercent: profitPercentage };
    } else {
      return { isWinning: false, profitLossAmount: -amount, profitLossPercent: -100 };
    }
  }, [trade.entry_price, trade.direction, trade.amount, displayPrice, profitPercentage]);
  
  // Format remaining time
  const formatTime = (seconds: number): string => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `${seconds}s`;
  };
  
  // Format profit/loss amount
  const formatPL = (amount: number): string => {
    if (amount >= 0) {
      return `+$${amount.toFixed(0)}`;
    }
    return `-$${Math.abs(amount).toFixed(0)}`;
  };
  
  const isCall = trade.direction === 'call';
  
  // Different colors for arrow (cyan/magenta) vs candles (green/red)
  const arrowColor = isCall ? '#00d4ff' : '#ff00d4'; // Cyan for CALL, Magenta for PUT
  const lineColor = isCall ? '#22c55e' : '#ef4444'; // Keep line same as candle direction
  
  // Profit/Loss badge colors
  const plBgColor = isWinning === null ? '#6b7280' : isWinning ? '#22c55e' : '#ef4444';
  const plTextColor = '#fff';
  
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
  
  // Profit/Loss badge position - further right of timer
  const plBadgeX = timerBadgeX + (isMobile ? 42 : 55);
  const plBadgeY = timerBadgeY;
  
  // Calculate timer badge dimensions
  const timerText = formatTime(remainingTime);
  const badgeWidth = isMobile ? 38 : 48;
  const badgeHeight = isMobile ? 16 : 20;
  const fontSize = isMobile ? 10 : 12;
  
  // P/L badge dimensions
  const plText = formatPL(profitLossAmount);
  const plBadgeWidth = isMobile ? 42 : 52;
  const plBadgeHeight = isMobile ? 16 : 20;
  
  return (
    <g className="active-trade-marker">
      {/* Entry Price Line - Simple dashed line */}
      <line
        x1={0}
        y1={entryY}
        x2={chartWidth}
        y2={entryY}
        stroke={lineColor}
        strokeWidth={isMobile ? 1 : 1.5}
        strokeDasharray="6 4"
        opacity="0.5"
      />
      
      {/* Entry price badge with direction arrow */}
      <rect
        x="2"
        y={entryY - (isMobile ? 10 : 12)}
        width={isMobile ? (trade.entry_price >= 1000 ? 62 : 56) : (trade.entry_price >= 1000 ? 72 : 64)}
        height={isMobile ? 20 : 24}
        fill={lineColor}
        rx="4"
        opacity="0.95"
      />
      {/* Direction arrow symbol */}
      <text
        x={isMobile ? 12 : 14}
        y={entryY + (isMobile ? 4 : 5)}
        textAnchor="middle"
        fontSize={isMobile ? 10 : 13}
        fill="white"
        fontWeight="bold"
      >
        {isCall ? '▲' : '▼'}
      </text>
      {/* Entry price text */}
      <text
        x={isMobile ? (trade.entry_price >= 1000 ? 38 : 35) : (trade.entry_price >= 1000 ? 44 : 40)}
        y={entryY + (isMobile ? 4 : 5)}
        textAnchor="middle"
        fontSize={isMobile ? 9 : 11}
        fill="white"
        fontWeight="bold"
        fontFamily="monospace"
      >
        {trade.entry_price < 1 ? trade.entry_price.toFixed(5) : trade.entry_price >= 1000 ? trade.entry_price.toFixed(2) : trade.entry_price.toFixed(4)}
      </text>
      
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
      
      {/* Real-time Profit/Loss Badge */}
      {remainingTime > 0 && (
        <g>
          {/* P/L Badge background */}
          <rect
            x={plBadgeX - plBadgeWidth / 2}
            y={plBadgeY - plBadgeHeight / 2}
            width={plBadgeWidth}
            height={plBadgeHeight}
            rx={plBadgeHeight / 2}
            fill={plBgColor}
            stroke="#000"
            strokeWidth={1}
            opacity="0.95"
            style={{ filter: `drop-shadow(0 0 3px ${plBgColor})` }}
          />
          
          {/* P/L text */}
          <text
            x={plBadgeX}
            y={plBadgeY}
            textAnchor="middle"
            dominantBaseline="central"
            fill={plTextColor}
            fontSize={fontSize}
            fontWeight="bold"
            fontFamily="monospace"
          >
            {plText}
          </text>
        </g>
      )}
    </g>
  );
};

export default ActiveTradeMarker;
