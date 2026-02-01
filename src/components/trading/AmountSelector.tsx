import React, { useState, useEffect } from 'react';
import { Minus, Plus, DollarSign, Check } from 'lucide-react';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-mobile';

interface AmountSelectorProps {
  amount: string;
  onAmountChange: (amount: string) => void;
  disabled?: boolean;
  className?: string;
}

const QUICK_AMOUNTS = [5, 10, 25, 50, 100, 250, 500, 1000];

const AmountSelector: React.FC<AmountSelectorProps> = ({
  amount,
  onAmountChange,
  disabled = false,
  className = '',
}) => {
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(amount);

  useEffect(() => {
    setInputValue(amount);
  }, [amount]);

  const handleInputChange = (value: string) => {
    // Only allow numbers and decimal
    const cleanValue = value.replace(/[^0-9.]/g, '');
    setInputValue(cleanValue);
  };

  const adjustAmount = (delta: number) => {
    const current = parseFloat(inputValue) || 0;
    const newAmount = Math.max(1, current + delta);
    setInputValue(newAmount.toString());
  };

  const handleConfirm = () => {
    const numValue = parseFloat(inputValue);
    if (!isNaN(numValue) && numValue >= 1) {
      onAmountChange(numValue.toString());
    }
    setIsOpen(false);
  };

  const handleQuickAmount = (value: number) => {
    setInputValue(value.toString());
    onAmountChange(value.toString());
    setIsOpen(false);
  };

  const SelectorContent = () => (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-lg font-bold text-foreground">Trade Amount</h3>
        <p className="text-xs text-muted-foreground mt-1">Enter amount or use quick select</p>
      </div>

      {/* Main Amount Input with +/- */}
      <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 border border-border/50">
        <button
          onClick={() => adjustAmount(-10)}
          className="w-12 h-12 rounded-xl bg-destructive/20 hover:bg-destructive/30 flex items-center justify-center text-destructive transition-all active:scale-95 touch-manipulation"
        >
          <Minus className="w-5 h-5" />
        </button>
        
        <div className="flex-1 relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            inputMode="decimal"
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            className="w-full h-14 pl-10 pr-4 text-center text-2xl font-bold font-mono bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
            placeholder="100"
          />
        </div>
        
        <button
          onClick={() => adjustAmount(10)}
          className="w-12 h-12 rounded-xl bg-success/20 hover:bg-success/30 flex items-center justify-center text-success transition-all active:scale-95 touch-manipulation"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Small Adjustments */}
      <div className="flex items-center justify-center gap-2">
        {[-5, -1, +1, +5].map((delta) => (
          <button
            key={delta}
            onClick={() => adjustAmount(delta)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all active:scale-95 touch-manipulation ${
              delta < 0 
                ? 'bg-destructive/10 text-destructive hover:bg-destructive/20' 
                : 'bg-success/10 text-success hover:bg-success/20'
            }`}
          >
            {delta > 0 ? '+' : ''}{delta}
          </button>
        ))}
      </div>

      {/* Quick Amount Grid */}
      <div>
        <p className="text-xs text-muted-foreground mb-2 text-center">Quick Select</p>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((value) => (
            <button
              key={value}
              onClick={() => handleQuickAmount(value)}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all active:scale-95 touch-manipulation ${
                parseFloat(inputValue) === value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary'
              }`}
            >
              ${value}
            </button>
          ))}
        </div>
      </div>

      {/* Confirm Button */}
      <button
        onClick={handleConfirm}
        className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-base flex items-center justify-center gap-2 transition-all active:scale-[0.98] touch-manipulation"
      >
        <Check className="w-5 h-5" />
        Confirm ${parseFloat(inputValue) || 0}
      </button>
    </div>
  );

  const TriggerButton = () => (
    <div className={`flex items-center gap-1 ${className}`}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          const current = parseFloat(amount) || 0;
          const newAmount = Math.max(1, current - 10);
          onAmountChange(newAmount.toString());
        }}
        disabled={disabled}
        className="w-8 h-9 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95 disabled:opacity-50 touch-manipulation"
      >
        <Minus className="w-3 h-3" />
      </button>
      <div className="flex-1 h-9 px-2 rounded-lg bg-secondary/50 flex items-center justify-center cursor-pointer hover:bg-secondary/70 transition-colors">
        <span className="font-mono font-bold text-sm text-foreground">
          ${parseFloat(amount).toFixed(0)}
        </span>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          const current = parseFloat(amount) || 0;
          const newAmount = current + 10;
          onAmountChange(newAmount.toString());
        }}
        disabled={disabled}
        className="w-8 h-9 rounded-lg bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors active:scale-95 disabled:opacity-50 touch-manipulation"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger asChild disabled={disabled}>
          <div><TriggerButton /></div>
        </DrawerTrigger>
        <DrawerContent className="bg-card border-t border-border/50">
          <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-muted mb-2 mt-2" />
          <SelectorContent />
          <div className="pb-safe" />
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild disabled={disabled}>
        <div><TriggerButton /></div>
      </DialogTrigger>
      <DialogContent className="bg-card border-border/50 max-w-sm p-0">
        <SelectorContent />
      </DialogContent>
    </Dialog>
  );
};

export default AmountSelector;
