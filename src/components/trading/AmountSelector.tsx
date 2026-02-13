import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Minus, Plus, DollarSign, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';

interface AmountSelectorProps {
  amount: string;
  onAmountChange: (amount: string) => void;
  disabled?: boolean;
  className?: string;
}

const QUICK_AMOUNTS = [1, 5, 10, 25, 50, 100, 250, 500, 1000];

const AmountSelector: React.FC<AmountSelectorProps> = React.memo(({
  amount,
  onAmountChange,
  disabled = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(amount);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(amount);
  }, [amount]);

  // Auto-focus input when drawer/dialog opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleInputChange = useCallback((value: string) => {
    const cleanValue = value.replace(/[^0-9.]/g, '');
    setInputValue(cleanValue);
  }, []);

  const adjustAmount = useCallback((delta: number) => {
    setInputValue(prev => {
      const current = parseFloat(prev) || 0;
      return Math.max(1, current + delta).toString();
    });
  }, []);

  const handleConfirm = useCallback(() => {
    const numValue = parseFloat(inputValue);
    if (!isNaN(numValue) && numValue >= 1) {
      onAmountChange(numValue.toString());
    }
    setIsOpen(false);
  }, [inputValue, onAmountChange]);

  const handleQuickAmount = useCallback((value: number) => {
    setInputValue(value.toString());
    onAmountChange(value.toString());
    setIsOpen(false);
  }, [onAmountChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleConfirm();
    }
  }, [handleConfirm]);

  const SelectorContent = () => (
    <div className="p-5 space-y-4 bg-card/95 backdrop-blur-xl">
      {/* Header */}
      <h3 className="text-base font-bold text-foreground">Investment Amount</h3>

      {/* Amount Input with +/- */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => adjustAmount(-10)}
          className="w-12 h-12 rounded-xl bg-destructive/10 border border-destructive/20 hover:bg-destructive/20 flex items-center justify-center text-destructive transition-all active:scale-95 touch-manipulation"
        >
          <Minus className="w-5 h-5" />
        </button>
        
        <div className="flex-1 relative">
          <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full h-14 pl-9 pr-4 text-center text-2xl font-bold font-mono bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 text-foreground transition-all"
            placeholder="100"
          />
        </div>
        
        <button
          onClick={() => adjustAmount(10)}
          className="w-12 h-12 rounded-xl bg-success/10 border border-success/20 hover:bg-success/20 flex items-center justify-center text-success transition-all active:scale-95 touch-manipulation"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Fine Adjustments */}
      <div className="flex items-center justify-center gap-2">
        {[-5, -1, +1, +5].map((delta) => (
          <button
            key={delta}
            onClick={() => adjustAmount(delta)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 touch-manipulation border ${
              delta < 0 
                ? 'bg-destructive/8 text-destructive border-destructive/15 hover:bg-destructive/15' 
                : 'bg-success/8 text-success border-success/15 hover:bg-success/15'
            }`}
          >
            {delta > 0 ? '+' : ''}{delta}
          </button>
        ))}
      </div>

      {/* Quick Amount Grid */}
      <div className="grid grid-cols-3 gap-2">
        {QUICK_AMOUNTS.map((value) => (
          <button
            key={value}
            onClick={() => handleQuickAmount(value)}
            className={`py-3 rounded-xl text-sm font-bold transition-all active:scale-95 touch-manipulation border ${
              parseFloat(inputValue) === value
                ? 'bg-primary/15 text-primary border-primary/40 shadow-sm shadow-primary/10'
                : 'bg-muted/30 text-foreground border-border/20 hover:bg-muted/50 hover:border-border/40'
            }`}
          >
            ${value}
          </button>
        ))}
      </div>

      {/* Confirm Button */}
      <button
        onClick={handleConfirm}
        className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation shadow-lg shadow-primary/20"
      >
        <Check className="w-4 h-4" />
        Confirm ${parseFloat(inputValue) || 0}
      </button>
    </div>
  );

  const TriggerButton = () => (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          const current = parseFloat(amount) || 0;
          const newAmount = Math.max(1, current - 1);
          onAmountChange(newAmount.toString());
        }}
        disabled={disabled}
        className="w-9 h-full min-h-[40px] rounded-lg bg-secondary/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-90 disabled:opacity-50 touch-manipulation"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <div className="flex-1 h-full min-h-[40px] px-2 rounded-lg bg-secondary/50 flex items-center justify-center cursor-pointer hover:bg-secondary/70 transition-colors touch-manipulation">
        <span className="font-mono font-bold text-sm text-foreground">
          ${parseFloat(amount).toFixed(0)}
        </span>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          const current = parseFloat(amount) || 0;
          const newAmount = current + 1;
          onAmountChange(newAmount.toString());
        }}
        disabled={disabled}
        className="w-9 h-full min-h-[40px] rounded-lg bg-secondary/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-90 disabled:opacity-50 touch-manipulation"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild disabled={disabled}>
        <div><TriggerButton /></div>
      </DialogTrigger>
      <DialogContent
        className="bg-card border-border/50 max-w-sm w-[92vw] p-0"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <SelectorContent />
      </DialogContent>
    </Dialog>
  );
});

AmountSelector.displayName = 'AmountSelector';

export default AmountSelector;
