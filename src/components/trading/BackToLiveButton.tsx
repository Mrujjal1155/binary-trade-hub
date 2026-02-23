import React from 'react';
import { Radio, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface BackToLiveButtonProps {
  visible: boolean;
  onClick: () => void;
  className?: string;
  isLive?: boolean;
}

const BackToLiveButton: React.FC<BackToLiveButtonProps> = ({ visible, onClick, className, isLive = true }) => {
  // Always show the badge (LIVE or Paused), but the "Go Live" button only when not live
  return (
    <>
      {/* LIVE / Paused badge - always visible in top-right */}
      <div className={cn(
        "absolute right-3 top-3 z-20",
        "animate-in fade-in duration-300"
      )}>
        <Badge
          variant={isLive ? "default" : "secondary"}
          className={cn(
            "px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
            isLive
              ? "bg-success text-success-foreground border-success/50"
              : "bg-muted text-muted-foreground border-border"
          )}
        >
          <Radio className={cn("w-2.5 h-2.5 mr-1", isLive && "animate-pulse")} />
          {isLive ? 'LIVE' : 'Paused'}
        </Badge>
      </div>

      {/* Go Live button - only when paused */}
      {visible && (
        <button
          onClick={onClick}
          className={cn(
            "absolute right-4 bottom-4 z-20",
            "flex items-center gap-2 px-3 py-2 rounded-lg",
            "bg-primary text-primary-foreground",
            "shadow-lg hover:shadow-xl",
            "transition-all duration-300 ease-out",
            "hover:scale-105 active:scale-95",
            "animate-in fade-in slide-in-from-right-4",
            className
          )}
        >
          <Radio className="w-4 h-4 animate-pulse" />
          <span className="text-sm font-medium">Go Live</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </>
  );
};

export default BackToLiveButton;
