import React from 'react';
import { Bell } from 'lucide-react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card border-b border-border/50">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-3 py-2">
        {/* Left: Live Status + Balance */}
        <div className="flex items-center gap-2">
          {/* Live Indicator */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-success/20">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span className="text-xs font-semibold text-success">LIVE</span>
          </div>

          {/* Balance Switcher */}
          <BalanceSwitcher />
        </div>

        {/* Right: Notification + Deposit */}
        <div className="flex items-center gap-2">
          {/* Notification Bell */}
          <button className="relative p-2 rounded-lg hover:bg-secondary/50 transition-colors">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
          </button>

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
