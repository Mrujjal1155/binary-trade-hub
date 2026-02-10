import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { Gift, Wallet } from 'lucide-react';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card/80 backdrop-blur-xl border-b border-border/30">
      {/* Main Top Bar - Compact single row */}
      <div className="flex items-center justify-between px-3 py-1.5">
        {/* Left: Referral badge - subtle */}
        <button
          onClick={() => navigate('/referral')}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20 transition-all hover:bg-primary/15 active:scale-95"
        >
          <Gift className="w-3 h-3 text-primary" />
          <span className="text-[10px] font-semibold text-primary">Refer 5%</span>
        </button>

        {/* Right: Notification + Deposit */}
        <div className="flex items-center gap-2">
          <NotificationPanel />
          <button
            onClick={() => navigate('/wallet')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success text-white font-semibold text-xs transition-all hover:bg-success/90 active:scale-95"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Deposit</span>
          </button>
        </div>
      </div>

      {/* Promo Banner - Controlled by Admin */}
      {featureToggles?.bonus_enabled && (
        <div className="px-3 pb-1.5">
          <div className="flex items-center justify-center gap-2 px-3 py-1 rounded-lg bg-success/10 border border-success/20">
            <span className="px-1.5 py-0.5 rounded bg-success text-white text-[10px] font-bold">
              {featureToggles.bonus_percentage}%
            </span>
            <span className="text-[10px] text-success font-medium">{featureToggles.bonus_text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradingTopBar;
