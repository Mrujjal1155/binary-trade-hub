import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ManualTimeInputProps {
  mode: 'timer' | 'time';
  onConfirm: (hours: number, minutes: number, seconds?: number) => void;
  onCancel: () => void;
}

const ManualTimeInput: React.FC<ManualTimeInputProps> = ({ mode, onConfirm, onCancel }) => {
  const now = new Date();
  const [hours, setHours] = useState(mode === 'time' ? now.getHours() : 0);
  const [minutes, setMinutes] = useState(mode === 'time' ? now.getMinutes() + 1 : 1);
  const [seconds, setSeconds] = useState(0);

  const adjustValue = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    current: number,
    delta: number,
    max: number
  ) => {
    let newValue = current + delta;
    if (newValue < 0) newValue = max;
    if (newValue > max) newValue = 0;
    setter(newValue);
  };

  const handleConfirm = () => {
    if (mode === 'timer') {
      onConfirm(hours, minutes, seconds);
    } else {
      onConfirm(hours, minutes);
    }
  };

  const SpinnerColumn = ({
    value,
    onChange,
    max,
    label,
  }: {
    value: number;
    onChange: React.Dispatch<React.SetStateAction<number>>;
    max: number;
    label: string;
  }) => (
    <div className="flex flex-col items-center">
      <span className="text-[10px] text-muted-foreground mb-1 uppercase">{label}</span>
      <button
        onClick={() => adjustValue(onChange, value, 1, max)}
        className="w-14 h-10 flex items-center justify-center rounded-t-lg bg-secondary/50 hover:bg-secondary transition-colors touch-manipulation active:scale-95"
      >
        <ChevronUp className="w-5 h-5 text-muted-foreground" />
      </button>
      <div className="w-14 h-14 flex items-center justify-center bg-secondary border-x border-border/50">
        <span className="text-2xl font-mono font-bold text-foreground">
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <button
        onClick={() => adjustValue(onChange, value, -1, max)}
        className="w-14 h-10 flex items-center justify-center rounded-b-lg bg-secondary/50 hover:bg-secondary transition-colors touch-manipulation active:scale-95"
      >
        <ChevronDown className="w-5 h-5 text-muted-foreground" />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col items-center py-4">
      <h3 className="text-sm font-medium text-foreground mb-4">
        {mode === 'timer' ? 'Set Duration' : 'Set Time'}
      </h3>
      
      <div className="flex items-center gap-2">
        <SpinnerColumn
          value={hours}
          onChange={setHours}
          max={mode === 'timer' ? 23 : 23}
          label={mode === 'timer' ? 'HRS' : 'HOUR'}
        />
        <span className="text-2xl font-bold text-muted-foreground mt-6">:</span>
        <SpinnerColumn
          value={minutes}
          onChange={setMinutes}
          max={59}
          label="MIN"
        />
        {mode === 'timer' && (
          <>
            <span className="text-2xl font-bold text-muted-foreground mt-6">:</span>
            <SpinnerColumn
              value={seconds}
              onChange={setSeconds}
              max={59}
              label="SEC"
            />
          </>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3 mt-6 w-full px-4">
        <button
          onClick={onCancel}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200"
        >
          <X className="w-4 h-4" />
          <span className="text-sm font-medium">Cancel</span>
        </button>
        <button
          onClick={handleConfirm}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
        >
          <Check className="w-4 h-4" />
          <span className="text-sm font-medium">Confirm</span>
        </button>
      </div>
    </div>
  );
};

export default ManualTimeInput;
