import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

interface TradeResult {
  id: string;
  status: 'won' | 'lost' | 'refund';
  profit: number;
  amount: number;
  marketSymbol: string;
  expiryTime: number;
  timestamp: number;
}

interface TradeResultToastProps {
  result: TradeResult;
  onDismiss: (id: string) => void;
  index: number;
}

const TradeResultToast = React.forwardRef<HTMLDivElement, TradeResultToastProps>(({ result, onDismiss, index }, ref) => {
  const [isVisible, setIsVisible] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    // Trigger animation after mount
    const showTimer = requestAnimationFrame(() => {
      setIsVisible(true);
    });

    // Auto dismiss after 2 seconds
    const dismissTimer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onDismiss(result.id), 300);
    }, 2000);

    return () => {
      cancelAnimationFrame(showTimer);
      clearTimeout(dismissTimer);
    };
  }, [result.id, onDismiss]);

  const formatExpiry = (seconds: number) => {
    if (seconds >= 3600) return `${Math.floor(seconds / 3600)}h`;
    if (seconds >= 60) return `${Math.floor(seconds / 60)}m`;
    return `${seconds}s`;
  };

  const isWin = result.status === 'won';
  const isRefund = result.status === 'refund';
  const displayAmount = isRefund ? result.amount : Math.abs(result.profit);
  const prefix = isWin ? '+' : isRefund ? '+' : '-';

  // Calculate offset for stacking
  const offsetY = index * 70;

  return (
    <div
      ref={ref}
      className={`
        fixed z-[100] max-w-[260px] w-auto pointer-events-auto
        transition-all duration-300 ease-out
        ${isVisible 
          ? 'opacity-100' 
          : 'opacity-0'
        }
      `}
      style={{
        top: isMobile ? `${64 + offsetY}px` : `${16 + offsetY}px`,
        left: isMobile ? '50%' : 'auto',
        right: isMobile ? 'auto' : '16px',
        transform: isMobile 
          ? `translateX(-50%) translateY(${isVisible ? '0' : '-16px'})` 
          : `translateY(${isVisible ? '0' : '-16px'})`,
      }}
    >
      <div
        className={`
          flex items-center gap-3 px-4 py-3 rounded-2xl
          backdrop-blur-xl border shadow-2xl
          ${isWin 
            ? 'bg-success/20 border-success/40 shadow-success/20' 
            : isRefund
              ? 'bg-warning/20 border-warning/40 shadow-warning/20'
              : 'bg-destructive/20 border-destructive/40 shadow-destructive/20'
          }
        `}
        style={{
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          background: isWin 
            ? 'rgba(34, 197, 94, 0.15)' 
            : isRefund 
              ? 'rgba(245, 158, 11, 0.15)' 
              : 'rgba(239, 68, 68, 0.15)',
        }}
      >
        {/* Result Icon */}
        <div className={`
          w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
          ${isWin 
            ? 'bg-success/30' 
            : isRefund 
              ? 'bg-warning/30' 
              : 'bg-destructive/30'
          }
        `}>
          {isWin ? (
            <CheckCircle2 className="w-5 h-5 text-success" />
          ) : isRefund ? (
            <RefreshCw className="w-5 h-5 text-warning" />
          ) : (
            <XCircle className="w-5 h-5 text-destructive" />
          )}
        </div>

        {/* Content */}
        <div className="flex flex-col min-w-0">
          {/* Amount */}
          <div className={`
            text-lg font-bold font-mono leading-tight
            ${isWin 
              ? 'text-success' 
              : isRefund 
                ? 'text-warning' 
                : 'text-destructive'
            }
          `}>
            {prefix}${displayAmount.toFixed(2)}
          </div>
          
          {/* Market Info */}
          <div className="text-xs text-muted-foreground font-medium truncate">
            {result.marketSymbol} • {formatExpiry(result.expiryTime)}
          </div>
        </div>
      </div>
    </div>
  );
});
TradeResultToast.displayName = 'TradeResultToast';

// Toast Container to manage multiple toasts - renders via portal
interface TradeResultToastContainerProps {
  results: TradeResult[];
  onDismiss: (id: string) => void;
}

export const TradeResultToastContainer: React.FC<TradeResultToastContainerProps> = ({ 
  results, 
  onDismiss 
}) => {
  const handleDismiss = useCallback((id: string) => {
    onDismiss(id);
  }, [onDismiss]);

  // Use portal to render toasts at document body level
  if (results.length === 0) return null;

  return createPortal(
    <>
      {results.map((result, index) => (
        <TradeResultToast 
          key={result.id} 
          result={result} 
          onDismiss={handleDismiss}
          index={index}
        />
      ))}
    </>,
    document.body
  );
};

export default TradeResultToast;
export type { TradeResult };
