import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Minus, Plus, DollarSign, Percent, ArrowLeftRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

interface AmountSelectorProps {
  amount: string;
  onAmountChange: (amount: string) => void;
  disabled?: boolean;
  className?: string;
}

const QUICK_AMOUNTS = [1, 5, 10, 25, 50, 100, 250, 500, 1000];
const QUICK_PERCENTAGES = [5, 10, 15, 25, 50, 75, 100];

type InputMode = 'dollar' | 'percent';

const AmountSelector: React.FC<AmountSelectorProps> = React.memo(({
  amount,
  onAmountChange,
  disabled = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(amount);
  const [inputMode, setInputMode] = useState<InputMode>(() => {
    const saved = localStorage.getItem('tradeInputMode');
    return (saved as InputMode) || 'dollar';
  });
  const [percentValue, setPercentValue] = useState('10');
  const inputRef = useRef<HTMLInputElement>(null);
  const { wallet } = useAuth();
  const { isDemo } = useTrading();

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;

  useEffect(() => {
    if (inputMode === 'dollar') {
      setInputValue(amount);
    }
  }, [amount, inputMode]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Persist mode
  useEffect(() => {
    localStorage.setItem('tradeInputMode', inputMode);
  }, [inputMode]);

  // When in percent mode, recalculate dollar amount when balance changes
  useEffect(() => {
    if (inputMode === 'percent' && balance > 0) {
      const pct = parseFloat(percentValue) || 0;
      const dollarAmount = Math.max(1, Math.floor(balance * pct / 100));
      onAmountChange(dollarAmount.toString());
    }
  }, [balance, inputMode, percentValue, onAmountChange]);

  const handleInputChange = useCallback((value: string) => {
    const cleanValue = value.replace(/[^0-9.]/g, '');
    if (inputMode === 'dollar') {
      setInputValue(cleanValue);
    } else {
      // Clamp percent to 100
      const num = parseFloat(cleanValue);
      if (!isNaN(num) && num > 100) {
        setPercentValue('100');
      } else {
        setPercentValue(cleanValue);
      }
    }
  }, [inputMode]);

  const adjustAmount = useCallback((delta: number) => {
    if (inputMode === 'dollar') {
      setInputValue(prev => {
        const current = parseFloat(prev) || 0;
        return Math.max(1, current + delta).toString();
      });
    } else {
      setPercentValue(prev => {
        const current = parseFloat(prev) || 0;
        return Math.min(100, Math.max(1, current + delta)).toString();
      });
    }
  }, [inputMode]);

  const handleConfirm = useCallback(() => {
    if (inputMode === 'dollar') {
      const numValue = parseFloat(inputValue);
      if (!isNaN(numValue) && numValue >= 1) {
        onAmountChange(numValue.toString());
      }
    } else {
      const pct = parseFloat(percentValue) || 0;
      const dollarAmount = Math.max(1, Math.floor(balance * pct / 100));
      onAmountChange(dollarAmount.toString());
    }
    setIsOpen(false);
  }, [inputValue, percentValue, inputMode, balance, onAmountChange]);

  const handleQuickAmount = useCallback((value: number) => {
    if (inputMode === 'dollar') {
      setInputValue(value.toString());
      onAmountChange(value.toString());
    } else {
      setPercentValue(value.toString());
      const dollarAmount = Math.max(1, Math.floor(balance * value / 100));
      onAmountChange(dollarAmount.toString());
    }
    setIsOpen(false);
  }, [onAmountChange, inputMode, balance]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleConfirm();
    }
  }, [handleConfirm]);

  const toggleMode = useCallback(() => {
    setInputMode(prev => {
      const next = prev === 'dollar' ? 'percent' : 'dollar';
      if (next === 'percent' && balance > 0) {
        // Convert current dollar amount to percentage
        const currentAmount = parseFloat(amount) || 0;
        const pct = Math.min(100, Math.round((currentAmount / balance) * 100));
        setPercentValue(pct > 0 ? pct.toString() : '10');
      } else if (next === 'dollar') {
        setInputValue(amount);
      }
      return next;
    });
  }, [amount, balance]);

  const getDisplayDollar = (): string => {
    if (inputMode === 'percent') {
      const pct = parseFloat(percentValue) || 0;
      return Math.max(1, Math.floor(balance * pct / 100)).toString();
    }
    return inputValue;
  };

  // JSX variable instead of inline component to prevent unmount/remount on re-render
  const selectorContent = (
    <div className="flex flex-col h-full">
      {/* Header - Mode Switch (pill style) */}
      <div className="flex-shrink-0 px-4 pt-4 pb-3">
        <div className="flex rounded-full p-1 bg-muted">
          <button
            onClick={() => inputMode === 'percent' && toggleMode()}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-bold transition-all duration-200",
              inputMode === 'dollar'
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <DollarSign className="w-4 h-4" />
            Amount
          </button>
          <button
            onClick={() => inputMode === 'dollar' && toggleMode()}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-sm font-bold transition-all duration-200",
              inputMode === 'percent'
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Percent className="w-4 h-4" />
            Balance %
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
        {/* Amount Input with +/- */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => adjustAmount(inputMode === 'dollar' ? -10 : -5)}
            className="w-12 h-12 rounded-xl flex items-center justify-center text-destructive transition-all active:scale-95 touch-manipulation bg-muted"
          >
            <Minus className="w-5 h-5" />
          </button>
          
          <div className="flex-1 relative">
            {inputMode === 'dollar' ? (
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
            ) : (
              <Percent className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
            )}
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              value={inputMode === 'dollar' ? inputValue : percentValue}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className={`w-full h-12 text-center text-xl font-bold font-mono rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-foreground transition-all bg-muted ${
                inputMode === 'dollar' ? 'pl-8 pr-3' : 'pl-3 pr-8'
              }`}
              placeholder={inputMode === 'dollar' ? '100' : '10'}
            />
          </div>
          
          <button
            onClick={() => adjustAmount(inputMode === 'dollar' ? 10 : 5)}
            className="w-12 h-12 rounded-xl flex items-center justify-center text-success transition-all active:scale-95 touch-manipulation bg-muted"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Equivalent display for percent mode */}
        {inputMode === 'percent' && (
          <div className="text-center text-xs text-muted-foreground">
            ≈ <span className="font-mono font-bold text-foreground">${getDisplayDollar()}</span> of ${balance.toFixed(2)} balance
          </div>
        )}

        {/* Fine Adjustments */}
        <div className="flex items-center justify-center gap-1.5">
          {(inputMode === 'dollar' ? [-5, -1, +1, +5] : [-10, -5, +5, +10]).map((delta) => (
            <button
              key={delta}
              onClick={() => adjustAmount(delta)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 touch-manipulation bg-muted ${
                delta < 0 
                  ? 'text-destructive' 
                  : 'text-success'
              }`}
            >
              {delta > 0 ? '+' : ''}{delta}{inputMode === 'percent' ? '%' : ''}
            </button>
          ))}
        </div>

        {/* Quick Amount / Percentage Grid */}
        <div className="grid grid-cols-3 gap-2">
          {(inputMode === 'dollar' ? QUICK_AMOUNTS : QUICK_PERCENTAGES).map((value) => {
            const currentVal = inputMode === 'dollar' ? parseFloat(inputValue) : parseFloat(percentValue);
            return (
              <button
                key={value}
                onClick={() => handleQuickAmount(value)}
                className={cn(
                  "py-3.5 rounded-xl text-sm font-bold transition-all active:scale-95 touch-manipulation",
                  currentVal === value
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                    : "bg-muted text-foreground hover:bg-muted/80"
                )}
              >
                {inputMode === 'dollar' ? `$${value}` : `${value}%`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer - Confirm */}
      <div className="flex-shrink-0 px-4 pb-4 pt-2">
        <button
          onClick={handleConfirm}
          className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation shadow-lg shadow-primary/30"
        >
          {inputMode === 'dollar' ? <DollarSign className="w-4 h-4" /> : <Percent className="w-4 h-4" />}
          Confirm ${getDisplayDollar()}
        </button>
      </div>
    </div>
  );

  const handleDecrementClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (inputMode === 'percent') {
      const current = parseFloat(percentValue) || 0;
      const newPct = Math.max(1, current - 5).toString();
      setPercentValue(newPct);
      const dollarAmount = Math.max(1, Math.floor(balance * parseFloat(newPct) / 100));
      onAmountChange(dollarAmount.toString());
    } else {
      const current = parseFloat(amount) || 0;
      onAmountChange(Math.max(1, current - 1).toString());
    }
  }, [inputMode, percentValue, balance, onAmountChange, amount]);

  const handleIncrementClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (inputMode === 'percent') {
      const current = parseFloat(percentValue) || 0;
      const newPct = Math.min(100, current + 5).toString();
      setPercentValue(newPct);
      const dollarAmount = Math.max(1, Math.floor(balance * parseFloat(newPct) / 100));
      onAmountChange(dollarAmount.toString());
    } else {
      const current = parseFloat(amount) || 0;
      onAmountChange((current + 1).toString());
    }
  }, [inputMode, percentValue, balance, onAmountChange, amount]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild disabled={disabled}>
        <div className={`flex items-center gap-1.5 ${className}`}>
          <button
            onClick={handleDecrementClick}
            disabled={disabled}
            className="w-9 h-full min-h-[40px] rounded-lg bg-secondary/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-90 disabled:opacity-50 touch-manipulation"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="flex-1 h-full min-h-[40px] px-2 rounded-lg bg-secondary/50 flex items-center justify-center cursor-pointer hover:bg-secondary/70 transition-colors touch-manipulation">
            <span className="font-mono font-bold text-sm text-foreground">
              {inputMode === 'percent' ? `${percentValue}%` : `$${parseFloat(amount).toFixed(0)}`}
            </span>
          </div>
          <button
            onClick={handleIncrementClick}
            disabled={disabled}
            className="w-9 h-full min-h-[40px] rounded-lg bg-secondary/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-90 disabled:opacity-50 touch-manipulation"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-[400px] w-[92vw] p-0 overflow-hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Select Amount</DialogTitle>
        <div className="h-[520px] max-h-[78vh]">
          {selectorContent}
        </div>
      </DialogContent>
    </Dialog>
  );
});

AmountSelector.displayName = 'AmountSelector';

export default AmountSelector;
