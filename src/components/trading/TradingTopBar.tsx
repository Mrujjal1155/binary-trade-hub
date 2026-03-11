import React from 'react';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import { Wallet, Globe, UsersRound, Trophy } from 'lucide-react';

const TradingTopBar: React.FC = () => {
  const { data: featureToggles } = useFeatureToggles();
  const navigate = useNavigate();

  return (
    <div className="bg-card/60 backdrop-blur-2xl border-b border-border/10">
      {/* Main Top Bar */}
      <div className="flex items-center justify-between px-2 sm:px-3 py-1.5 gap-1.5">
        {/* Left: Wallet Button */}
        <button
          onClick={() => navigate('/wallet')}
          className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-emerald-500/90 to-teal-500/90 text-white transition-all duration-200 hover:shadow-lg hover:shadow-emerald-500/20 active:scale-95 shrink-0 px-2.5 py-1 sm:px-4 sm:py-1.5"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-white/10 opacity-50" />
          <div className="relative flex flex-col items-center gap-0">
            <div className="flex items-center gap-1">
              <Wallet className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span className="text-[10px] sm:text-xs font-bold tracking-wide">Wallet</span>
            </div>
            <span className="text-[7px] sm:text-[9px] font-medium opacity-75 leading-tight">Deposit & Withdraw</span>
          </div>
        </button>

        {/* Center: Balance Switcher */}
        <div className="flex-1 flex items-center justify-center mx-0.5 min-w-0">
          <BalanceSwitcher />
        </div>

        {/* Right: Platform Link + Copy Trade */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Web Trading Platform - Desktop only */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-muted/20 border border-border/10 text-muted-foreground text-[11px] font-medium">
            <Globe className="w-3.5 h-3.5" />
            <span>Web Trading Platform</span>
          </div>

          {/* Copy Trade - Desktop only */}
          <button
            onClick={() => navigate('/copy-trading')}
            className="hidden sm:flex group relative overflow-hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500/90 to-purple-600/90 text-white transition-all duration-200 hover:shadow-lg hover:shadow-violet-500/20 active:scale-95 px-3 py-1.5"
          >
            <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-white/10 opacity-50 pointer-events-none" />
            <UsersRound className="relative w-3.5 h-3.5" />
            <span className="relative text-[11px] font-bold tracking-wide">Copy Trade</span>
          </button>

          {/* Leaderboard - Desktop only */}
          <button
            onClick={() => navigate('/top')}
            className="hidden sm:flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500/90 to-orange-500/90 text-white transition-all duration-200 hover:shadow-lg hover:shadow-amber-500/20 active:scale-95 px-3 py-1.5"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-white/10 opacity-50 rounded-xl pointer-events-none" />
            <Trophy className="relative w-3.5 h-3.5" />
            <span className="relative text-[11px] font-bold tracking-wide">Leaderboard</span>
          </button>

          {/* Copy Trade button for mobile */}
          <button
            onClick={() => navigate('/copy-trading')}
            className="sm:hidden group relative overflow-hidden rounded-xl bg-gradient-to-r from-violet-500/90 to-purple-600/90 text-white transition-all duration-200 hover:shadow-lg hover:shadow-violet-500/20 active:scale-95 px-2.5 py-1"
          >
            <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-white/10 opacity-50" />
            <div className="relative flex flex-col items-center gap-0">
              <div className="flex items-center gap-1">
                <UsersRound className="w-3 h-3" />
                <span className="text-[10px] font-bold tracking-wide">Copy Trade</span>
              </div>
              <span className="text-[7px] font-medium opacity-75 leading-tight">Trade with Experts</span>
            </div>
          </button>
        </div>
      </div>

      {/* Promo Banner - Controlled by Admin */}
      {featureToggles?.bonus_enabled && (
        <div className="px-3 pb-2">
          <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500/8 via-emerald-500/4 to-emerald-500/8 border border-emerald-500/15 backdrop-blur-sm">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500 text-white text-xs font-bold shadow-sm shadow-emerald-500/25">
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
