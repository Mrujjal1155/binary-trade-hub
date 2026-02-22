import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, CircleDollarSign, Sparkles, Star, Eye, Coins, Gamepad2, Banknote } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { useNavigate } from 'react-router-dom';
import { useCurrentAccountLevel } from '@/hooks/useAccountLevel';
import AccountLevelsDialog from '@/components/dashboard/AccountLevelsDialog';

interface BalanceSwitcherProps {
  compact?: boolean;
}

const BalanceSwitcher: React.FC<BalanceSwitcherProps> = ({ compact = false }) => {
  const { wallet } = useAuth();
  const { isDemo, setIsDemo } = useDemoMode();
  const [showDropdown, setShowDropdown] = useState(false);
  const [accountLevelsOpen, setAccountLevelsOpen] = useState(false);
  const navigate = useNavigate();
  const { currentLevel } = useCurrentAccountLevel();

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;
  const realBalance = wallet?.real_balance || 0;

  const dropdownContent = showDropdown ? (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0"
        style={{ 
          zIndex: 99998, 
          backgroundColor: 'rgba(0, 0, 0, 0.7)' 
        }}
        onClick={() => setShowDropdown(false)} 
      />
      
      {/* Dropdown Content */}
      <div 
        className="fixed rounded-2xl shadow-2xl overflow-hidden left-4 right-4 lg:left-1/2 lg:right-auto lg:w-[400px] lg:-translate-x-1/2"
        style={{ 
          zIndex: 99999,
          top: '50%',
          transform: 'translateY(-50%)',
          backgroundColor: '#1a1a2e',
          border: '1px solid #2d2d44'
        }}
      >
        {/* Header */}
        <div 
          className="px-4 py-3"
          style={{ 
            backgroundColor: '#252540',
            borderBottom: '1px solid #2d2d44'
          }}
        >
          <p className="text-sm font-medium" style={{ color: '#a0a0b0' }}>Select Account</p>
        </div>

        <div className="p-3 space-y-2" style={{ backgroundColor: '#1a1a2e' }}>
          {/* Demo Account Option */}
          <button
            onClick={() => { setIsDemo(true); setShowDropdown(false); }}
            className="w-full flex items-center gap-3 px-4 py-4 rounded-xl transition-all duration-200 touch-manipulation"
            style={{
              backgroundColor: isDemo ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
              border: isDemo ? '2px solid rgba(139, 92, 246, 0.4)' : '2px solid transparent'
            }}
          >
            {/* Icon */}
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
              style={{
                backgroundColor: isDemo ? '#8b5cf6' : 'rgba(139, 92, 246, 0.2)',
                color: isDemo ? '#fff' : '#8b5cf6'
              }}
            >
              <Sparkles className="w-6 h-6" />
            </div>

            {/* Account Info */}
            <div className="flex-1 text-left min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base font-semibold" style={{ color: '#ffffff' }}>Demo Account</span>
                {isDemo && (
                  <span 
                    className="px-2 py-0.5 rounded text-[10px] font-bold"
                    style={{ backgroundColor: '#8b5cf6', color: '#fff' }}
                  >
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-sm" style={{ color: '#a0a0b0' }}>Practice trading • Risk free</p>
            </div>

            {/* Balance */}
            <div className="text-right flex-shrink-0">
              <span className="font-mono text-base font-bold" style={{ color: '#8b5cf6' }}>
                ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </button>

          {/* Real Account Option */}
          <button
            onClick={() => { setIsDemo(false); setShowDropdown(false); }}
            className="w-full flex items-center gap-3 px-4 py-4 rounded-xl transition-all duration-200 touch-manipulation"
            style={{
              backgroundColor: !isDemo ? 'rgba(34, 197, 94, 0.15)' : 'transparent',
              border: !isDemo ? '2px solid rgba(34, 197, 94, 0.4)' : '2px solid transparent'
            }}
          >
            {/* Icon */}
            <div 
              className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
              style={{
                backgroundColor: !isDemo ? '#22c55e' : 'rgba(34, 197, 94, 0.2)',
                color: !isDemo ? '#fff' : '#22c55e'
              }}
            >
              <CircleDollarSign className="w-6 h-6" />
            </div>

            {/* Account Info */}
            <div className="flex-1 text-left min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base font-semibold" style={{ color: '#ffffff' }}>Live Account</span>
                {!isDemo && (
                  <span 
                    className="px-2 py-0.5 rounded text-[10px] font-bold"
                    style={{ backgroundColor: '#22c55e', color: '#fff' }}
                  >
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-sm" style={{ color: '#a0a0b0' }}>
                {realBalance > 0 ? 'Real money trading' : 'Deposit required to trade'}
              </p>
            </div>

            {/* Balance */}
            <div className="text-right flex-shrink-0">
              <span 
                className="font-mono text-base font-bold"
                style={{ color: realBalance > 0 ? '#22c55e' : '#f59e0b' }}
              >
                ${realBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </button>
        </div>

        {/* Account Level */}
        {currentLevel && (
          <div className="px-3 pb-2" style={{ backgroundColor: '#1a1a2e' }}>
            <button
              onClick={() => { setShowDropdown(false); setAccountLevelsOpen(true); }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all touch-manipulation"
              style={{ backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid #2d2d44' }}
            >
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4" style={{ color: currentLevel.color }} />
                <div className="text-left">
                  <span className="text-xs font-bold" style={{ color: currentLevel.color }}>
                    {currentLevel.name}:
                  </span>
                  <span className="text-xs ml-1" style={{ color: '#a0a0b0' }}>
                    +{currentLevel.bonus_percentage}% profit
                  </span>
                </div>
              </div>
              <Eye className="w-4 h-4" style={{ color: '#a0a0b0' }} />
            </button>
          </div>
        )}

        {/* Deposit CTA for Real Account with 0 balance */}
        {!isDemo && realBalance === 0 && (
          <div className="px-3 pb-3" style={{ backgroundColor: '#1a1a2e' }}>
            <button
              onClick={() => { navigate('/wallet'); setShowDropdown(false); }}
              className="w-full py-3 rounded-xl font-semibold text-base transition-opacity touch-manipulation"
              style={{
                background: 'linear-gradient(to right, #22c55e, #16a34a)',
                color: '#fff'
              }}
            >
              <Coins className="w-4 h-4 inline mr-1" /> Deposit Now to Start Trading
            </button>
          </div>
        )}

        {/* Footer hint */}
        <div 
          className="px-4 py-3"
          style={{ 
            backgroundColor: '#252540',
            borderTop: '1px solid #2d2d44'
          }}
        >
          <p className="text-xs text-center flex items-center justify-center gap-1" style={{ color: '#a0a0b0' }}>
            {isDemo 
              ? <><Gamepad2 className="w-3.5 h-3.5 inline" /> Demo mode - Practice with virtual money</>
              : <><Banknote className="w-3.5 h-3.5 inline" /> Live mode - Trade with real balance</>}
          </p>
        </div>
      </div>
    </>
  ) : null;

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

      {/* Portal for Dropdown */}
      {typeof document !== 'undefined' && createPortal(dropdownContent, document.body)}

      <AccountLevelsDialog open={accountLevelsOpen} onOpenChange={setAccountLevelsOpen} />
    </div>
  );
};

export default BalanceSwitcher;
