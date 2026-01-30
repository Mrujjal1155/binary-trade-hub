import React from 'react';
import { Radio, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BackToLiveButtonProps {
  visible: boolean;
  onClick: () => void;
  className?: string;
}

const BackToLiveButton: React.FC<BackToLiveButtonProps> = ({ visible, onClick, className }) => {
  if (!visible) return null;

  return (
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
      <span className="text-sm font-medium">Back to Live</span>
      <ArrowRight className="w-4 h-4" />
    </button>
  );
};

export default BackToLiveButton;
