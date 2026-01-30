import React, { useState } from 'react';
import { ChevronDown, Wallet, CircleDollarSign, Sparkles } from 'lucide-react';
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
            className="fixed inset-0 z-[100]" 
            onClick={() => setShowDropdown(false)} 
          />
          
          {/* Dropdown Content */}
          <div className="absolute left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-0 top-full mt-2 z-[110] w-[calc(100vw-24px)] sm:w-72 max-w-80 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Header */}
            <div className="px-4 py-3 bg-secondary/30 border-b border-border/50">
              <p className="text-xs font-medium text-muted-foreground">Select Account</p>
            </div>

            <div className="p-2 space-y-1">
              {/* Demo Account Option */}
              <button
                onClick={() => { setIsDemo(true); setShowDropdown(false); }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 ${
                  isDemo 
                    ? 'bg-primary/10 border-2 border-primary/40' 
                    : 'hover:bg-secondary/50 border-2 border-transparent'
                }`}
              >
                {/* Icon */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isDemo ? 'bg-primary text-primary-foreground' : 'bg-primary/20 text-primary'
                }`}>
                  <Sparkles className="w-5 h-5" />
                </div>

                {/* Account Info */}
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">Demo Account</span>
                    {isDemo && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary text-primary-foreground">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">Practice trading • Risk free</p>
                </div>

                {/* Balance */}
                <div className="text-right">
                  <span className="font-mono text-sm font-bold text-primary">
                    ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </button>

              {/* Real Account Option */}
              <button
                onClick={() => { setIsDemo(false); setShowDropdown(false); }}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 ${
                  !isDemo 
                    ? 'bg-success/10 border-2 border-success/40' 
                    : 'hover:bg-secondary/50 border-2 border-transparent'
                }`}
              >
                {/* Icon */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  !isDemo ? 'bg-success text-success-foreground' : 'bg-success/20 text-success'
                }`}>
                  <CircleDollarSign className="w-5 h-5" />
                </div>

                {/* Account Info */}
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">Live Account</span>
                    {!isDemo && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-success text-success-foreground">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {realBalance > 0 ? 'Real money trading' : 'Deposit required to trade'}
                  </p>
                </div>

                {/* Balance */}
                <div className="text-right">
                  <span className={`font-mono text-sm font-bold ${realBalance > 0 ? 'text-success' : 'text-warning'}`}>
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
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-success to-success/80 text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                >
                  💰 Deposit Now to Start Trading
                </button>
              </div>
            )}

            {/* Footer hint */}
            <div className="px-4 py-2.5 bg-secondary/20 border-t border-border/50">
              <p className="text-[11px] text-muted-foreground text-center">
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
