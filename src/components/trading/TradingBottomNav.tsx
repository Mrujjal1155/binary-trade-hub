import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BarChart3, MessageCircleQuestion, User, Gift, MoreHorizontal } from 'lucide-react';
import MoreMenuDrawer from './MoreMenuDrawer';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path?: string;
  action?: 'more';
  badge?: number;
  isBonus?: boolean;
}

const TradingBottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const { data: featureToggles } = useFeatureToggles();

  const bonusPercentage = featureToggles?.bonus_percentage || 70;

  const navItems: NavItem[] = [
    { icon: <BarChart3 className="w-5 h-5" />, label: 'Chart', path: '/dashboard' },
    { icon: <MessageCircleQuestion className="w-5 h-5" />, label: 'Help', path: '/support-tickets' },
    { icon: <User className="w-5 h-5" />, label: 'Profile', path: '/profile' },
    { 
      icon: <Gift className="w-5 h-5" />, 
      label: `${bonusPercentage}% Bonus`, 
      path: '/wallet',
      isBonus: true 
    },
    { icon: <MoreHorizontal className="w-5 h-5" />, label: 'More', action: 'more' },
  ];

  const handleNavClick = (item: NavItem) => {
    if (item.action === 'more') {
      setShowMoreMenu(true);
    } else if (item.path) {
      navigate(item.path);
    }
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden">
        {/* Glassmorphism background */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/90 to-background/80 backdrop-blur-xl" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-success/5" />
        
        {/* Top border glow */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        
        <div className="relative flex items-center justify-around py-2 pb-safe">
          {navItems.map((item, index) => {
            const isActive = item.path && location.pathname === item.path;
            const isBonus = item.isBonus;
            
            return (
              <button
                key={index}
                onClick={() => handleNavClick(item)}
                className={`relative flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-300 min-w-[60px] ${
                  isBonus 
                    ? 'text-success' 
                    : isActive 
                      ? 'text-primary' 
                      : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {/* Active indicator */}
                {isActive && !isBonus && (
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
                )}
                
                {/* Bonus special styling */}
                {isBonus ? (
                  <div className="relative">
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-success/30 to-success/10 blur-md animate-pulse" />
                    <div className="relative flex flex-col items-center gap-1 px-2 py-1 rounded-lg bg-gradient-to-br from-success/20 to-success/5 border border-success/30">
                      <div className="relative">
                        {item.icon}
                        <span className="absolute -top-1 -right-2 px-1 py-0.5 rounded text-[8px] font-bold bg-success text-white animate-bounce">
                          HOT
                        </span>
                      </div>
                      <span className="text-[9px] font-bold whitespace-nowrap">{item.label}</span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className={`relative p-1.5 rounded-lg transition-all duration-300 ${
                      isActive 
                        ? 'bg-primary/15 shadow-[0_0_15px_rgba(var(--primary),0.3)]' 
                        : 'hover:bg-secondary/50'
                    }`}>
                      {item.icon}
                      {item.badge && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center rounded-full bg-destructive text-white text-[10px] font-bold">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className={`text-[10px] font-medium transition-all ${
                      isActive ? 'font-semibold' : ''
                    }`}>{item.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* More Menu Drawer */}
      <MoreMenuDrawer open={showMoreMenu} onClose={() => setShowMoreMenu(false)} />
    </>
  );
};

export default TradingBottomNav;
