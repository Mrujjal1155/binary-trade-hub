import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import { Wallet, UsersRound, Trophy } from 'lucide-react';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card border-b border-border/30">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-2 sm:px-3 h-12 gap-1.5">
        {/* Left: Wallet Button */}
        <button
          onClick={() => navigate('/wallet')}
          className="flex items-center gap-1.5 rounded-md bg-primary text-primary-foreground px-3 h-8 transition-colors hover:brightness-110 active:scale-95 shrink-0"
        >
          <Wallet className="w-3.5 h-3.5" />
          <span className="text-xs font-bold tracking-wide uppercase">Wallet</span>
        </button>

        {/* Center: Balance Switcher */}
        <div className="flex-1 flex items-center justify-center mx-1 min-w-0">
          <BalanceSwitcher />
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Copy Trade */}
          <button
            onClick={() => navigate('/copy-trading')}
            className="relative flex items-center gap-1.5 rounded-md bg-muted/30 border border-border/40 text-foreground px-2.5 sm:px-3 h-8 hover:bg-muted/50 hover:border-primary/40 transition-colors active:scale-95"
          >
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            <UsersRound className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-bold tracking-wide uppercase">Copy</span>
          </button>

          {/* Leaderboard - Desktop only */}
          <button
            onClick={() => navigate('/top')}
            className="hidden sm:flex items-center gap-1.5 rounded-md bg-muted/30 border border-border/40 text-foreground px-3 h-8 hover:bg-muted/50 hover:border-primary/40 transition-colors active:scale-95"
          >
            <Trophy className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-bold tracking-wide uppercase">Top</span>
          </button>
        </div>
      </div>

      {/* Promo Banner - Controlled by Admin */}
      {featureToggles?.bonus_enabled && (
        <div className="px-2 sm:px-3 pb-2">
          <div className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-md bg-success/10 border border-success/25">
            <span className="px-1.5 py-0.5 rounded bg-success text-success-foreground text-[10px] font-bold font-mono tabular-nums">
              {featureToggles.bonus_percentage}%
            </span>
            <span className="text-[11px] text-success font-semibold uppercase tracking-wider">{featureToggles.bonus_text}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TradingTopBar;
