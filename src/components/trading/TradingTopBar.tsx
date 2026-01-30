import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { Gift } from 'lucide-react';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card border-b border-border/50">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-3 py-2">
        {/* Left: HOT 5% - Referral */}
        <button
          onClick={() => navigate('/referral')}
          className="relative flex items-center transition-all duration-300 ease-out hover:scale-105 active:scale-95 mr-4"
        >
          {/* Glow effect */}
          <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 blur-sm" />
          
          <div className="relative flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-lg shadow-violet-500/30">
            <div className="relative">
              <Gift className="w-3.5 h-3.5 text-white" />
              <span className="absolute -top-1.5 -right-2.5 px-1 py-0.5 rounded text-[5px] font-bold bg-white text-violet-500 animate-pulse">
                HOT
              </span>
            </div>
            <span className="text-[10px] font-bold text-white">5%</span>
          </div>
        </button>

        {/* Center: Balance Switcher */}
        <div className="flex items-center justify-center">
          <BalanceSwitcher />
        </div>

        {/* Right: Notification + Deposit */}
        <div className="flex items-center gap-2">
          {/* Notification Panel */}
          <NotificationPanel />

          {/* Deposit Button */}
          <button
            onClick={() => navigate('/wallet')}
            className="px-4 py-2 rounded-lg bg-success hover:bg-success/90 text-white font-semibold text-sm transition-colors"
          >
            Deposit
          </button>
        </div>
      </div>

      {/* Promo Banner - Controlled by Admin */}
      {featureToggles?.bonus_enabled && (
        <div className="px-3 pb-2">
          <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-success/20 via-success/10 to-success/20 border border-success/30">
            <span className="px-2 py-0.5 rounded-full bg-success text-white text-xs font-bold">
              {featureToggles.bonus_percentage}%
            </span>
            <span className="text-xs text-success font-medium">{featureToggles.bonus_text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradingTopBar;
