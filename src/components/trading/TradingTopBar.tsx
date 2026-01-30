import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { Flame, Gift } from 'lucide-react';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card border-b border-border/50">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-3 py-2">
        {/* Left: HOT Badges */}
        <div className="flex items-center gap-1.5">
          {/* HOT 70% - Copy Trading */}
          <button
            onClick={() => navigate('/copy-trading')}
            className="flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 transition-all duration-200 shadow-md shadow-orange-500/30"
          >
            <Flame className="w-3 h-3 text-white animate-pulse" />
            <span className="text-[9px] font-bold text-white">HOT</span>
            <span className="text-[9px] font-bold text-yellow-300">70%</span>
          </button>
          
          {/* HOT 5% - Referral */}
          <button
            onClick={() => navigate('/referral')}
            className="flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 transition-all duration-200 shadow-md shadow-emerald-500/30"
          >
            <Gift className="w-3 h-3 text-white" />
            <span className="text-[9px] font-bold text-white">HOT</span>
            <span className="text-[9px] font-bold text-yellow-300">5%</span>
          </button>
        </div>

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
