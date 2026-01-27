import React, { useState } from 'react';
import { Bell, ChevronDown, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useNavigate } from 'react-router-dom';

const TradingTopBar: React.FC = () => {
  const { wallet } = useAuth();
  const { isDemo, setIsDemo } = useTrading();
  const { data: featureToggles } = useFeatureToggles();
  const [showBalanceDropdown, setShowBalanceDropdown] = useState(false);
  const navigate = useNavigate();

  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;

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

          {/* Balance Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowBalanceDropdown(!showBalanceDropdown)}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-secondary/50 hover:bg-secondary/80 transition-colors"
            >
              <Wallet className="w-4 h-4 text-muted-foreground" />
              <span className="font-mono font-semibold text-sm text-foreground">
                ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
            </button>

            {/* Dropdown */}
            {showBalanceDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-[100]" 
                  onClick={() => setShowBalanceDropdown(false)} 
                />
                <div className="absolute left-0 top-full mt-1 z-[110] w-52 bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
                  <div className="p-2">
                    <button
                      onClick={() => { setIsDemo(false); setShowBalanceDropdown(false); }}
                      className={`w-full flex items-center justify-between px-3 py-3 rounded-lg hover:bg-secondary/50 transition-colors ${!isDemo ? 'bg-success/10 border border-success/20' : ''}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-success" />
                        <span className="text-sm font-medium text-foreground">Real Account</span>
                      </div>
                      <span className="font-mono text-sm font-semibold text-foreground">
                        ${(wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </button>
                    <button
                      onClick={() => { setIsDemo(true); setShowBalanceDropdown(false); }}
                      className={`w-full flex items-center justify-between px-3 py-3 rounded-lg hover:bg-secondary/50 transition-colors mt-1 ${isDemo ? 'bg-primary/10 border border-primary/20' : ''}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                        <span className="text-sm font-medium text-foreground">Demo Account</span>
                      </div>
                      <span className="font-mono text-sm font-semibold text-foreground">
                        ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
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
