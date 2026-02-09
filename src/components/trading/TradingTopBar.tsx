import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { Gift, Wallet } from 'lucide-react';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card/80 backdrop-blur-xl border-b border-border/30">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-3 py-2">
        {/* Left: HOT 5% - Referral */}
        <button
          onClick={() => navigate('/referral')}
          className="relative flex items-center transition-all duration-300 ease-out hover:scale-105 active:scale-95 mr-4"
        >
          <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 blur-sm" />
          <div className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-lg shadow-violet-500/25">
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
          <NotificationPanel />

          {/* Deposit Button - Glassmorphism style */}
          <button
            onClick={() => navigate('/wallet')}
            className="group relative overflow-hidden px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm transition-all duration-200 hover:shadow-lg hover:shadow-emerald-500/25 active:scale-95"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-white/0 to-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              <span>Deposit</span>
            </div>
          </button>
        </div>
      </div>

      {/* Promo Banner - Controlled by Admin */}
      {featureToggles?.bonus_enabled && (
        <div className="px-3 pb-2">
          <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-xs font-bold shadow-sm shadow-emerald-500/30">
              {featureToggles.bonus_percentage}%
            </span>
            <span className="text-xs text-emerald-400 font-medium">{featureToggles.bonus_text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradingTopBar;
