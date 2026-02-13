import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Timer, ChevronLeft, Keyboard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTrading } from '@/contexts/TradingContext';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-mobile';
import ManualTimeInput from './ManualTimeInput';

interface TimeTimerSelectorProps {
  className?: string;
}

type SelectorMode = 'timer' | 'time';

// Duration presets in seconds
const TIMER_PRESETS = [
  { label: '00:05', value: 5 },
  { label: '00:10', value: 10 },
  { label: '00:15', value: 15 },
  { label: '00:30', value: 30 },
  { label: '01:00', value: 60 },
  { label: '02:00', value: 120 },
  { label: '05:00', value: 300 },
  { label: '10:00', value: 600 },
  { label: '15:00', value: 900 },
  { label: '30:00', value: 1800 },
  { label: '01:00:00', value: 3600 },
  { label: '02:00:00', value: 7200 },
];

const TimeTimerSelector: React.FC<TimeTimerSelectorProps> = React.memo(({ className }) => {
  const { selectedExpiry, setSelectedExpiry, expiryOptions } = useTrading();
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<SelectorMode>(() => {
    const saved = localStorage.getItem('tradingExpiryMode');
    return (saved as SelectorMode) || 'timer';
  });
  const [selectedDuration, setSelectedDuration] = useState<number>(selectedExpiry.value);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [timePresets, setTimePresets] = useState<{ label: string; value: Date; seconds: number }[]>([]);

  // Generate time presets based on current time
  const generateTimePresets = useCallback(() => {
    const now = new Date();
    const presets: { label: string; value: Date; seconds: number }[] = [];
    
    // Generate times at various intervals
    const intervals = [1, 2, 3, 4, 5, 10, 15, 30, 60, 120, 180, 240];
    
    intervals.forEach(minutes => {
      const time = new Date(now.getTime() + minutes * 60000);
      const hours = time.getHours().toString().padStart(2, '0');
      const mins = time.getMinutes().toString().padStart(2, '0');
      const secondsUntil = Math.floor((time.getTime() - now.getTime()) / 1000);
      
      presets.push({
        label: `${hours}:${mins}`,
        value: time,
        seconds: secondsUntil
      });
    });
    
    setTimePresets(presets);
  }, []);

  // Update time presets every minute
  useEffect(() => {
    generateTimePresets();
    const interval = setInterval(generateTimePresets, 60000);
    return () => clearInterval(interval);
  }, [generateTimePresets]);

  // Persist mode to localStorage
  useEffect(() => {
    localStorage.setItem('tradingExpiryMode', mode);
  }, [mode]);

  // Format duration for display
  const formatDuration = (seconds: number): string => {
    if (seconds >= 3600) {
      const hours = Math.floor(seconds / 3600);
      const mins = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;
      return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle timer preset selection
  const handleTimerSelect = (seconds: number) => {
    setSelectedDuration(seconds);
    const existingOption = expiryOptions.find(o => o.value === seconds);
    if (existingOption) {
      setSelectedExpiry(existingOption);
    } else {
      setSelectedExpiry({ label: formatDuration(seconds), value: seconds });
    }
    setIsOpen(false);
  };

  // Handle time preset selection
  const handleTimeSelect = (preset: { label: string; seconds: number }) => {
    setSelectedTime(preset.label);
    setSelectedDuration(preset.seconds);
    setSelectedExpiry({ label: preset.label, value: preset.seconds });
    setIsOpen(false);
  };

  // Handle manual duration input
  const handleManualDuration = (hours: number, minutes: number, seconds: number) => {
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    if (totalSeconds > 0) {
      handleTimerSelect(totalSeconds);
    }
    setShowManualInput(false);
  };

  // Handle manual time input
  const handleManualTime = (hours: number, minutes: number) => {
    const now = new Date();
    const target = new Date();
    target.setHours(hours, minutes, 0, 0);
    
    // If target time is before now, add a day
    if (target <= now) {
      target.setDate(target.getDate() + 1);
    }
    
    const secondsUntil = Math.floor((target.getTime() - now.getTime()) / 1000);
    const label = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    
    setSelectedTime(label);
    setSelectedDuration(secondsUntil);
    setSelectedExpiry({ label, value: secondsUntil });
    setShowManualInput(false);
    setIsOpen(false);
  };

  // Get display value for the trigger button
  const getDisplayValue = (): string => {
    if (mode === 'time' && selectedTime) {
      return selectedTime;
    }
    return formatDuration(selectedDuration);
  };

  // Selector content
  const SelectorContent = () => (
    <div className="flex flex-col h-full bg-card">
      {/* Header with Tabs */}
      <div className="flex-shrink-0 p-3 border-b border-border/50">
        <div className="flex bg-secondary/50 rounded-lg p-1">
          <button
            onClick={() => setMode('timer')}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200",
              mode === 'timer'
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Timer className="w-4 h-4" />
            <span>TIMER</span>
          </button>
          <button
            onClick={() => setMode('time')}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200",
              mode === 'time'
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Clock className="w-4 h-4" />
            <span>TIME</span>
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-3">
        {showManualInput ? (
          <ManualTimeInput
            mode={mode}
            onConfirm={mode === 'timer' ? handleManualDuration : (h, m) => handleManualTime(h, m)}
            onCancel={() => setShowManualInput(false)}
          />
        ) : mode === 'timer' ? (
          /* Timer Presets Grid */
          <div className="grid grid-cols-3 gap-2">
            {TIMER_PRESETS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => handleTimerSelect(preset.value)}
                className={cn(
                  "py-3 px-2 rounded-lg text-sm font-mono font-medium transition-all duration-200 touch-manipulation active:scale-[0.98]",
                  selectedDuration === preset.value && mode === 'timer'
                    ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "bg-secondary/70 text-foreground hover:bg-secondary"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        ) : (
          /* Time Presets Grid */
          <div className="grid grid-cols-3 gap-2">
            {timePresets.map((preset, index) => (
              <button
                key={index}
                onClick={() => handleTimeSelect(preset)}
                className={cn(
                  "py-3 px-2 rounded-lg text-sm font-mono font-medium transition-all duration-200 touch-manipulation active:scale-[0.98]",
                  selectedTime === preset.label
                    ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "bg-secondary/70 text-foreground hover:bg-secondary"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer with Manual Input Button */}
      {!showManualInput && (
        <div className="flex-shrink-0 p-3 border-t border-border/50">
          <button
            onClick={() => setShowManualInput(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200"
          >
            <Keyboard className="w-4 h-4" />
            <span className="text-sm font-medium">Set manually</span>
          </button>
        </div>
      )}

      {/* Current Selection Display */}
      <div className="flex-shrink-0 px-3 pb-3">
        <div className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-secondary/30 border border-border/50">
          {mode === 'timer' ? (
            <>
              <Timer className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Timer:</span>
              <span className="font-mono font-bold text-foreground">{formatDuration(selectedDuration)}</span>
            </>
          ) : (
            <>
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Time:</span>
              <span className="font-mono font-bold text-foreground">{selectedTime || getDisplayValue()}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );

  // Trigger Button
  const TriggerButton = React.forwardRef<HTMLButtonElement, { onClick?: () => void }>((props, ref) => (
    <button
      ref={ref}
      {...props}
      className={cn(
        "flex items-center justify-center gap-2 px-3 py-2 rounded-xl hover:bg-secondary/80 transition-all duration-150 touch-manipulation active:scale-[0.97]",
        className
      )}
    >
      {mode === 'timer' ? (
        <Timer className="w-4 h-4 text-primary flex-shrink-0" />
      ) : (
        <Clock className="w-4 h-4 text-primary flex-shrink-0" />
      )}
      <span className="font-mono font-bold text-sm text-foreground">{getDisplayValue()}</span>
    </button>
  ));
  TriggerButton.displayName = 'TriggerButton';

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger asChild>
          <TriggerButton />
        </DrawerTrigger>
        <DrawerContent className="h-[75vh] max-h-[600px]">
          <div className="h-full">
            <SelectorContent />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <TriggerButton />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
        <div className="h-[500px]">
          <SelectorContent />
        </div>
      </DialogContent>
    </Dialog>
  );
});

TimeTimerSelector.displayName = 'TimeTimerSelector';

export default TimeTimerSelector;
