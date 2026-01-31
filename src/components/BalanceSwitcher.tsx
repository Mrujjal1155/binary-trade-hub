import React, { useState } from 'react';
import { ChevronDown, CircleDollarSign, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useNavigate } from 'react-router-dom';

interface BalanceSwitcherProps {
  compact?: boolean;
}

const BalanceSwitcher: React.FC<BalanceSwitcherProps> = ({ compact = false }) => {
  const { wallet } = useAuth();
  const { isDemo, setIsDemo } = useTrading();
  const [showDropdown, setShowDropdown] = useState(false);
  const navigate = useNavigate();

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const realBalance = wallet?.real_balance || 0;

  return (
    <div className="relative">
      {/* Main Balance Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200 border ${
          isDemo 
            ? 'bg-primary/10 border-primary/30 hover:bg-primary/20' 
            : 'bg-success/10 border-success/30 hover:bg-success/20'
        }`}
      >
        {/* Account Type Badge */}
        <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
          isDemo 
            ? 'bg-primary/20 text-primary' 
            : 'bg-success/20 text-success'
        }`}>
          {isDemo ? (
            <>
              <Sparkles className="w-3 h-3" />
              Demo
            </>
          ) : (
            <>
              <CircleDollarSign className="w-3 h-3" />
              Live
            </>
          )}
        </div>

        {/* Balance Amount */}
        <span className={`font-mono font-bold text-sm ${isDemo ? 'text-primary' : 'text-success'}`}>
          ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>

        {/* Dropdown Arrow */}
        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${
          showDropdown ? 'rotate-180' : ''
        } ${isDemo ? 'text-primary' : 'text-success'}`} />
      </button>

      {/* Dropdown Menu */}
      {showDropdown && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-[9998] bg-black/60" 
            onClick={() => setShowDropdown(false)} 
          />
          
          {/* Dropdown Content - Fixed center for mobile, absolute for desktop */}
          <div 
            className="fixed left-4 right-4 top-1/2 -translate-y-1/2 z-[9999] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:translate-y-0 sm:mt-2 sm:w-80 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b" style={{ backgroundColor: 'hsl(var(--muted))', borderColor: 'hsl(var(--border))' }}>
              <p className="text-sm font-medium text-muted-foreground">Select Account</p>
            </div>

            <div className="p-3 space-y-2" style={{ backgroundColor: 'hsl(var(--background))' }}>
              {/* Demo Account Option */}
              <button
                onClick={() => { setIsDemo(true); setShowDropdown(false); }}
                className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl transition-all duration-200 touch-manipulation ${
                  isDemo 
                    ? 'bg-primary/10 border-2 border-primary/40' 
                    : 'hover:bg-secondary/50 active:bg-secondary/70 border-2 border-transparent'
                }`}
              >
                {/* Icon */}
                <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                  isDemo ? 'bg-primary text-primary-foreground' : 'bg-primary/20 text-primary'
                }`}>
                  <Sparkles className="w-6 h-6" />
                </div>

                {/* Account Info */}
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-semibold text-foreground">Demo Account</span>
                    {isDemo && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary text-primary-foreground">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">Practice trading • Risk free</p>
                </div>

                {/* Balance */}
                <div className="text-right flex-shrink-0">
                  <span className="font-mono text-base font-bold text-primary">
                    ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </button>

              {/* Real Account Option */}
              <button
                onClick={() => { setIsDemo(false); setShowDropdown(false); }}
                className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl transition-all duration-200 touch-manipulation ${
                  !isDemo 
                    ? 'bg-success/10 border-2 border-success/40' 
                    : 'hover:bg-secondary/50 active:bg-secondary/70 border-2 border-transparent'
                }`}
              >
                {/* Icon */}
                <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                  !isDemo ? 'bg-success text-success-foreground' : 'bg-success/20 text-success'
                }`}>
                  <CircleDollarSign className="w-6 h-6" />
                </div>

                {/* Account Info */}
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-semibold text-foreground">Live Account</span>
                    {!isDemo && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-success text-success-foreground">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {realBalance > 0 ? 'Real money trading' : 'Deposit required to trade'}
                  </p>
                </div>

                {/* Balance */}
                <div className="text-right flex-shrink-0">
                  <span className={`font-mono text-base font-bold ${realBalance > 0 ? 'text-success' : 'text-warning'}`}>
                    ${realBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </button>
            </div>

            {/* Deposit CTA for Real Account with 0 balance */}
            {!isDemo && realBalance === 0 && (
              <div className="px-3 pb-3">
                <button
                  onClick={() => { navigate('/wallet'); setShowDropdown(false); }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-success to-success/80 text-white font-semibold text-base hover:opacity-90 active:opacity-80 transition-opacity touch-manipulation"
                >
                  💰 Deposit Now to Start Trading
                </button>
              </div>
            )}

            {/* Footer hint */}
            <div className="px-4 py-3 border-t" style={{ backgroundColor: 'hsl(var(--muted))', borderColor: 'hsl(var(--border))' }}>
              <p className="text-xs text-muted-foreground text-center">
                {isDemo 
                  ? '🎮 Demo mode - Practice with virtual money' 
                  : '💵 Live mode - Trade with real balance'}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BalanceSwitcher;
