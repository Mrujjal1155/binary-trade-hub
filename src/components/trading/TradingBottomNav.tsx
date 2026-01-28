import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, MessageCircleQuestion, User, Gift, MoreHorizontal } from 'lucide-react';
import MoreMenuDrawer from './MoreMenuDrawer';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path?: string;
  action?: 'more';
  isBonus?: boolean;
}

const TradingBottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const { data: featureToggles } = useFeatureToggles();

  const bonusPercentage = featureToggles?.bonus_percentage || 70;

  const navItems: NavItem[] = [
    { icon: <Home className="w-5 h-5" />, label: 'Home', path: '/dashboard' },
    { icon: <MessageCircleQuestion className="w-5 h-5" />, label: 'Help', path: '/support' },
    { icon: <User className="w-5 h-5" />, label: 'Profile', path: '/profile' },
    { 
      icon: <Gift className="w-5 h-5" />, 
      label: `${bonusPercentage}%`, 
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
      <div className="bg-card border-t border-border/50 lg:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item, index) => {
            const isActive = item.path && location.pathname === item.path;
            const isBonus = item.isBonus;
            
            return (
              <button
                key={index}
                onClick={() => handleNavClick(item)}
                className={`relative flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl min-w-[50px] transition-all duration-300 ease-out ${
                  isBonus 
                    ? 'text-success' 
                    : isActive 
                      ? 'text-primary scale-105' 
                      : 'text-muted-foreground hover:text-foreground active:scale-95'
                }`}
              >
                {isActive && !isBonus && (
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary transition-all duration-300 animate-fade-in" />
                )}
                
                {isBonus ? (
                  <div className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg bg-success/20 border border-success/30 transition-transform duration-200 hover:scale-105 active:scale-95">
                    <div className="relative">
                      {item.icon}
                      <span className="absolute -top-1 -right-2 px-1 rounded text-[6px] font-bold bg-success text-white animate-pulse">
                        HOT
                      </span>
                    </div>
                    <span className="text-[9px] font-bold">{item.label}</span>
                  </div>
                ) : (
                  <>
                    <div className={`p-1.5 rounded-lg transition-all duration-300 ease-out ${
                      isActive 
                        ? 'bg-primary/15 shadow-sm shadow-primary/20' 
                        : 'hover:bg-muted/50'
                    }`}>
                      <div className={`transition-transform duration-200 ${isActive ? 'scale-110' : ''}`}>
                        {item.icon}
                      </div>
                    </div>
                    <span className={`text-[10px] font-medium transition-all duration-200 ${
                      isActive ? 'font-semibold' : ''
                    }`}>{item.label}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <MoreMenuDrawer open={showMoreMenu} onClose={() => setShowMoreMenu(false)} />
    </>
  );
};

export default TradingBottomNav;
