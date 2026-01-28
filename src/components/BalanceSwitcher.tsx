import React, { useState } from 'react';
import { ChevronDown, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

interface BalanceSwitcherProps {
  compact?: boolean;
}

const BalanceSwitcher: React.FC<BalanceSwitcherProps> = ({ compact = false }) => {
  const { wallet } = useAuth();
  const { isDemo, setIsDemo } = useTrading();
  const [showDropdown, setShowDropdown] = useState(false);

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const accountLabel = isDemo ? 'Demo' : 'Live';

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary/50 hover:bg-secondary/80 transition-colors border border-border/50"
      >
        <Wallet className="w-4 h-4 text-primary" />
        {!compact && (
          <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${isDemo ? 'bg-primary/20 text-primary' : 'bg-success/20 text-success'}`}>
            {accountLabel}
          </span>
        )}
        <span className="font-mono font-semibold text-sm text-foreground">
          ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <>
          <div 
            className="fixed inset-0 z-[100]" 
            onClick={() => setShowDropdown(false)} 
          />
          <div className="absolute right-0 top-full mt-2 z-[110] w-56 bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="p-2 space-y-1">
              {/* Live Account Option */}
              <button
                onClick={() => { setIsDemo(false); setShowDropdown(false); }}
                className={`w-full flex items-center justify-between px-3 py-3 rounded-lg hover:bg-secondary/50 transition-colors ${!isDemo ? 'bg-success/10 border border-success/30' : ''}`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-3 h-3 rounded-full ${!isDemo ? 'bg-success animate-pulse' : 'bg-success/50'}`} />
                  <div className="text-left">
                    <span className="text-sm font-medium text-foreground block">Live Account</span>
                    <span className="text-xs text-muted-foreground">Real money trading</span>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-success">
                  ${(wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </button>

              {/* Demo Account Option */}
              <button
                onClick={() => { setIsDemo(true); setShowDropdown(false); }}
                className={`w-full flex items-center justify-between px-3 py-3 rounded-lg hover:bg-secondary/50 transition-colors ${isDemo ? 'bg-primary/10 border border-primary/30' : ''}`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-3 h-3 rounded-full ${isDemo ? 'bg-primary animate-pulse' : 'bg-primary/50'}`} />
                  <div className="text-left">
                    <span className="text-sm font-medium text-foreground block">Demo Account</span>
                    <span className="text-xs text-muted-foreground">Practice trading</span>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-primary">
                  ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </button>
            </div>

            {/* Footer hint */}
            <div className="px-3 py-2 bg-secondary/30 border-t border-border/50">
              <p className="text-xs text-muted-foreground text-center">
                {isDemo ? 'Switch to Live for real trading' : 'Switch to Demo to practice'}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BalanceSwitcher;
