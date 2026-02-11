import React from 'react';

interface RSIPanelProps {
  data: number[];
  width: number;
  height: number;
  candleWidth: number;
  candleGap: number;
}

export const RSIPanel: React.FC<RSIPanelProps> = ({ 
  data, 
  width, 
  height, 
  candleWidth, 
  candleGap 
}) => {
  const padding = 2;
  const chartHeight = height - padding * 2;
  
  // RSI scale is 0-100
  const valueToY = (value: number) => {
    return padding + chartHeight - (value / 100) * chartHeight;
  };
  
  // Generate polyline points
  const points = data.map((val, i) => {
    if (isNaN(val)) return '';
    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
    const y = valueToY(val);
    return `${x},${y}`;
  }).filter(Boolean).join(' ');
  
  // RSI levels
  const levels = [70, 50, 30];
  
  // Current RSI value
  const currentRSI = data.filter(v => !isNaN(v)).pop();
  const rsiColor = currentRSI && currentRSI >= 70 
    ? '#ef4444' // Overbought - red
    : currentRSI && currentRSI <= 30 
      ? '#22c55e' // Oversold - green
      : '#a855f7'; // Neutral - purple
  
  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      {/* Header - Mobile Optimized */}
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-purple-400">RSI (14)</span>
          {currentRSI !== undefined && (
            <span 
              className="text-[10px] sm:text-xs font-bold"
              style={{ color: rsiColor }}
            >
              {currentRSI.toFixed(1)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] text-muted-foreground">
          <span className="text-success">30 OS</span>
          <span className="text-destructive">70 OB</span>
        </div>
      </div>
      
      {/* Chart */}
      <div className="relative" style={{ height: height }}>
        {/* Level labels - Responsive */}
        <div className="absolute right-0.5 sm:right-1 top-0 bottom-0 w-6 sm:w-8 flex flex-col justify-between text-[7px] sm:text-[8px] text-muted-foreground font-mono z-10 py-0.5 sm:py-1">
          <span>70</span>
          <span>50</span>
          <span>30</span>
        </div>
        
        <div className="w-full h-full pr-7 sm:pr-9">
          <svg 
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            {/* Background */}
            <rect x="0" y="0" width={width} height={height} fill="transparent" />
            
            {/* Overbought zone (70-100) */}
            <rect 
              x="0" 
              y={valueToY(100)} 
              width={width} 
              height={valueToY(70) - valueToY(100)}
              fill="rgba(239, 68, 68, 0.08)"
            />
            
            {/* Oversold zone (0-30) */}
            <rect 
              x="0" 
              y={valueToY(30)} 
              width={width} 
              height={valueToY(0) - valueToY(30)}
              fill="rgba(34, 197, 94, 0.08)"
            />
            
            {/* Level lines */}
            {levels.map(level => (
              <line
                key={level}
                x1="0"
                y1={valueToY(level)}
                x2={width}
                y2={valueToY(level)}
                stroke={level === 70 ? 'rgba(239, 68, 68, 0.5)' : level === 30 ? 'rgba(34, 197, 94, 0.5)' : 'rgba(255, 255, 255, 0.2)'}
                strokeWidth="1"
                strokeDasharray={level === 50 ? '4 4' : '2 2'}
              />
            ))}
            
            {/* RSI Line */}
            <polyline
              fill="none"
              stroke="#a855f7"
              strokeWidth="1.5"
              points={points}
            />
            
            {/* Current value dot */}
            {currentRSI !== undefined && (
              <circle
                cx={data.length * candleWidth + candleWidth / 2 - candleGap}
                cy={valueToY(currentRSI)}
                r="3"
                fill={rsiColor}
              >
                <animate
                  attributeName="r"
                  values="3;4;3"
                  dur="1s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

interface MACDPanelProps {
  data: {
    macd: number[];
    signal: number[];
    histogram: number[];
  };
  width: number;
  height: number;
  candleWidth: number;
  candleGap: number;
}

export const MACDPanel: React.FC<MACDPanelProps> = ({ 
  data, 
  width, 
  height, 
  candleWidth, 
  candleGap 
}) => {
  const padding = 2;
  const chartHeight = height - padding * 2;
  
  // Find min/max for scaling
  const allValues = [
    ...data.macd.filter(v => !isNaN(v)),
    ...data.signal.filter(v => !isNaN(v)),
    ...data.histogram.filter(v => !isNaN(v))
  ];
  
  if (allValues.length === 0) {
    return (
      <div className="w-full border-t border-border/50 bg-card/50" style={{ height: height + 24 }}>
        <div className="flex items-center gap-2 px-2 py-1 border-b border-border/30">
          <span className="text-xs font-medium text-cyan-400">MACD (12, 26, 9)</span>
        </div>
        <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
          Loading...
        </div>
      </div>
    );
  }
  
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const range = Math.max(Math.abs(maxVal), Math.abs(minVal)) * 2 || 1;
  
  const valueToY = (value: number) => {
    // Center at 0
    return padding + chartHeight / 2 - (value / (range / 2)) * (chartHeight / 2);
  };
  
  // Generate polyline points for MACD and Signal
  const macdPoints = data.macd.map((val, i) => {
    if (isNaN(val)) return '';
    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
    const y = valueToY(val);
    return `${x},${y}`;
  }).filter(Boolean).join(' ');
  
  const signalPoints = data.signal.map((val, i) => {
    if (isNaN(val)) return '';
    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
    const y = valueToY(val);
    return `${x},${y}`;
  }).filter(Boolean).join(' ');
  
  // Current values
  const currentMACD = data.macd.filter(v => !isNaN(v)).pop();
  const currentSignal = data.signal.filter(v => !isNaN(v)).pop();
  const currentHist = data.histogram.filter(v => !isNaN(v)).pop();
  
  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      {/* Header - Mobile Optimized */}
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-cyan-400">MACD</span>
          <span className="text-[8px] sm:text-[10px] text-muted-foreground hidden sm:inline">(12, 26, 9)</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 text-[8px] sm:text-[9px]">
          {currentMACD !== undefined && (
            <span className="text-cyan-400">
              <span className="hidden sm:inline">MACD: </span>
              <span className="font-bold">{currentMACD.toFixed(2)}</span>
            </span>
          )}
          {currentSignal !== undefined && (
            <span className="text-orange-400 hidden sm:inline">
              Signal: <span className="font-bold">{currentSignal.toFixed(2)}</span>
            </span>
          )}
          {currentHist !== undefined && (
            <span className={currentHist >= 0 ? 'text-success' : 'text-destructive'}>
              <span className="hidden sm:inline">Hist: </span>
              <span className="font-bold">{currentHist.toFixed(2)}</span>
            </span>
          )}
        </div>
      </div>
      
      {/* Chart */}
      <div className="relative" style={{ height: height }}>
        <div className="w-full h-full">
          <svg 
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            {/* Zero line */}
            <line
              x1="0"
              y1={valueToY(0)}
              x2={width}
              y2={valueToY(0)}
              stroke="rgba(255, 255, 255, 0.3)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            
            {/* Histogram bars */}
            {data.histogram.map((val, i) => {
              if (isNaN(val)) return null;
              const x = (i + 1) * candleWidth - candleGap;
              const barWidth = Math.max(candleWidth - candleGap * 2, 1);
              const zeroY = valueToY(0);
              const valY = valueToY(val);
              const barHeight = Math.abs(valY - zeroY);
              const barY = val >= 0 ? valY : zeroY;
              const color = val >= 0 ? 'rgba(34, 197, 94, 0.6)' : 'rgba(239, 68, 68, 0.6)';
              
              return (
                <rect
                  key={i}
                  x={x}
                  y={barY}
                  width={barWidth}
                  height={barHeight}
                  fill={color}
                />
              );
            })}
            
            {/* Signal Line */}
            <polyline
              fill="none"
              stroke="#f97316"
              strokeWidth="1.5"
              points={signalPoints}
            />
            
            {/* MACD Line */}
            <polyline
              fill="none"
              stroke="#06b6d4"
              strokeWidth="1.5"
              points={macdPoints}
            />
          </svg>
        </div>
      </div>
    </div>
  );
};

// ============ Williams %R Panel ============
interface WilliamsRPanelProps {
  data: number[];
  width: number;
  height: number;
  candleWidth: number;
  candleGap: number;
}

export const WilliamsRPanel: React.FC<WilliamsRPanelProps> = ({ 
  data, width, height, candleWidth, candleGap 
}) => {
  const padding = 2;
  const chartHeight = height - padding * 2;
  
  // Williams %R scale is -100 to 0
  const valueToY = (value: number) => {
    return padding + chartHeight - ((value + 100) / 100) * chartHeight;
  };
  
  const points = data.map((val, i) => {
    if (isNaN(val)) return '';
    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
    const y = valueToY(val);
    return `${x},${y}`;
  }).filter(Boolean).join(' ');
  
  const levels = [-20, -50, -80];
  const currentVal = data.filter(v => !isNaN(v)).pop();
  const lineColor = currentVal !== undefined && currentVal >= -20 
    ? '#ef4444' 
    : currentVal !== undefined && currentVal <= -80 
      ? '#22c55e' 
      : '#f59e0b';
  
  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-amber-400">Williams %R (14)</span>
          {currentVal !== undefined && (
            <span className="text-[10px] sm:text-xs font-bold" style={{ color: lineColor }}>
              {currentVal.toFixed(1)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-[8px] sm:text-[9px] text-muted-foreground">
          <span className="text-destructive">-20 OB</span>
          <span className="text-success">-80 OS</span>
        </div>
      </div>
      
      <div className="relative" style={{ height }}>
        <div className="absolute right-0.5 sm:right-1 top-0 bottom-0 w-6 sm:w-8 flex flex-col justify-between text-[7px] sm:text-[8px] text-muted-foreground font-mono z-10 py-0.5 sm:py-1">
          <span>-20</span>
          <span>-50</span>
          <span>-80</span>
        </div>
        
        <div className="w-full h-full pr-7 sm:pr-9">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
            <rect x="0" y={valueToY(0)} width={width} height={valueToY(-20) - valueToY(0)} fill="rgba(239, 68, 68, 0.08)" />
            <rect x="0" y={valueToY(-80)} width={width} height={valueToY(-100) - valueToY(-80)} fill="rgba(34, 197, 94, 0.08)" />
            
            {levels.map(level => (
              <line key={level} x1="0" y1={valueToY(level)} x2={width} y2={valueToY(level)}
                stroke={level === -20 ? 'rgba(239, 68, 68, 0.5)' : level === -80 ? 'rgba(34, 197, 94, 0.5)' : 'rgba(255, 255, 255, 0.2)'}
                strokeWidth="1" strokeDasharray={level === -50 ? '4 4' : '2 2'} />
            ))}
            
            <polyline fill="none" stroke="#f59e0b" strokeWidth="1.5" points={points} />
            
            {currentVal !== undefined && (
              <circle cx={data.length * candleWidth + candleWidth / 2 - candleGap} cy={valueToY(currentVal)} r="3" fill={lineColor}>
                <animate attributeName="r" values="3;4;3" dur="1s" repeatCount="indefinite" />
              </circle>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

// ============ Momentum Panel ============
interface MomentumPanelProps {
  data: number[];
  width: number;
  height: number;
  candleWidth: number;
  candleGap: number;
}

export const MomentumPanel: React.FC<MomentumPanelProps> = ({ 
  data, width, height, candleWidth, candleGap 
}) => {
  const padding = 2;
  const chartHeight = height - padding * 2;
  
  const validData = data.filter(v => !isNaN(v));
  if (validData.length === 0) {
    return (
      <div className="w-full border-t border-border/50 bg-card/50" style={{ height: height + 24 }}>
        <div className="flex items-center gap-2 px-2 py-1 border-b border-border/30">
          <span className="text-xs font-medium text-emerald-400">Momentum (10)</span>
        </div>
        <div className="flex items-center justify-center h-full text-xs text-muted-foreground">Loading...</div>
      </div>
    );
  }
  
  const maxAbs = Math.max(Math.abs(Math.min(...validData)), Math.abs(Math.max(...validData))) || 1;
  
  const valueToY = (value: number) => {
    return padding + chartHeight / 2 - (value / maxAbs) * (chartHeight / 2);
  };
  
  const points = data.map((val, i) => {
    if (isNaN(val)) return '';
    const x = (i + 1) * candleWidth + candleWidth / 2 - candleGap;
    const y = valueToY(val);
    return `${x},${y}`;
  }).filter(Boolean).join(' ');
  
  const currentVal = validData[validData.length - 1];
  const lineColor = currentVal >= 0 ? '#22c55e' : '#ef4444';
  
  return (
    <div className="w-full border-t border-border/50 bg-card/50">
      <div className="flex items-center justify-between px-2 sm:px-3 py-1 sm:py-1.5 border-b border-border/30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] sm:text-xs font-medium text-emerald-400">Momentum (10)</span>
          <span className="text-[10px] sm:text-xs font-bold" style={{ color: lineColor }}>
            {currentVal.toFixed(2)}
          </span>
        </div>
      </div>
      
      <div className="relative" style={{ height }}>
        <div className="w-full h-full">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
            <line x1="0" y1={valueToY(0)} x2={width} y2={valueToY(0)}
              stroke="rgba(255, 255, 255, 0.3)" strokeWidth="1" strokeDasharray="4 4" />
            <polyline fill="none" stroke="#10b981" strokeWidth="1.5" points={points} />
            {currentVal !== undefined && (
              <circle cx={data.length * candleWidth + candleWidth / 2 - candleGap} cy={valueToY(currentVal)} r="3" fill={lineColor}>
                <animate attributeName="r" values="3;4;3" dur="1s" repeatCount="indefinite" />
              </circle>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
