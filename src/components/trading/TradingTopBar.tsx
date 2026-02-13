import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { Gift, Wallet, Globe } from 'lucide-react';
const TradingTopBar: React.FC = () => {
  const {
    data: featureToggles
  } = useFeatureToggles();
  const navigate = useNavigate();
  return <div className="bg-card/80 backdrop-blur-xl border-b border-border/30">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-2 sm:px-3 py-1.5">
        {/* Left: HOT 5% - Referral */}
        <button onClick={() => navigate('/referral')} className="relative flex items-center transition-all duration-300 ease-out hover:scale-105 active:scale-95 shrink-0">
          <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20 blur-sm" />
          <div className="relative flex items-center gap-1 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-md shadow-violet-500/25 px-[10px] py-[5px]">
            <Gift className="w-3 h-3 text-white" />
            <span className="text-[9px] font-bold text-white">5%</span>
          </div>
        </button>

        {/* Center: Balance Switcher */}
        <div className="flex-1 flex items-center justify-center mx-1.5 min-w-0">
          <BalanceSwitcher />
        </div>

        {/* Right: Platform Link + Notification + Deposit */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Web Trading Platform - Desktop only */}
          <a
            href={window.location.origin + '/trading'}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted/40 border border-border/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-200 text-[11px] font-medium"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Web Trading Platform</span>
          </a>

          <NotificationPanel />

          {/* Deposit Button - compact on mobile */}
          <button onClick={() => navigate('/wallet')} className="group relative overflow-hidden sm:px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-xs transition-all duration-200 hover:shadow-lg hover:shadow-emerald-500/25 active:scale-95 px-[10px]">
            <div className="relative flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Deposit</span>
            </div>
          </button>
        </div>
      </div>

      {/* Promo Banner - Controlled by Admin */}
      {featureToggles?.bonus_enabled && <div className="px-3 pb-2">
          <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-xs font-bold shadow-sm shadow-emerald-500/30">
              {featureToggles.bonus_percentage}%
            </span>
            <span className="text-xs text-emerald-400 font-medium">{featureToggles.bonus_text}</span>
          </div>
        </div>}
    </div>;
};
export default TradingTopBar;