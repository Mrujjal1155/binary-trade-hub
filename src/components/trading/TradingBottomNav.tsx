import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, MessageCircleQuestion, User, MoreHorizontal, Users } from 'lucide-react';
import MoreMenuDrawer from './MoreMenuDrawer';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path?: string;
  action?: 'more';
  isHighlighted?: boolean;
}

const TradingBottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const navItems: NavItem[] = [
    { icon: <Home className="w-5 h-5 lg:w-4 lg:h-4" />, label: 'Home', path: '/dashboard' },
    { icon: <Users className="w-5 h-5 lg:w-4 lg:h-4" />, label: 'Copy', path: '/copy-trading', isHighlighted: true },
    { icon: <MessageCircleQuestion className="w-5 h-5 lg:w-4 lg:h-4" />, label: 'Help', path: '/support' },
    { icon: <User className="w-5 h-5 lg:w-4 lg:h-4" />, label: 'Profile', path: '/profile' },
    { icon: <MoreHorizontal className="w-5 h-5 lg:w-4 lg:h-4" />, label: 'More', action: 'more' },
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
      {/* Mobile: Fixed bottom nav | Desktop: Inline horizontal nav */}
      <div className="bg-card border-t border-border/50 lg:border-t-0 lg:border-b lg:bg-transparent">
        <div className="flex items-center justify-around py-2 lg:py-1 lg:justify-center lg:gap-2">
          {navItems.map((item, index) => {
            const isActive = item.path && location.pathname === item.path;
            const isHighlighted = item.isHighlighted;
            
            if (isHighlighted) {
              return (
                <button
                  key={index}
                  onClick={() => handleNavClick(item)}
                  className="relative flex flex-col lg:flex-row items-center gap-0.5 lg:gap-1.5 px-2 lg:px-3 py-1 rounded-xl transition-all duration-300 ease-out hover:scale-105 active:scale-95"
                >
                  {/* Glow effect */}
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-orange-500/20 to-amber-500/20 blur-sm" />
                  
                  <div className="relative flex flex-col lg:flex-row items-center gap-0.5 lg:gap-1.5 px-2 lg:px-3 py-1 lg:py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 shadow-lg shadow-orange-500/30">
                    <div className="relative">
                      <div className="text-white">
                        {item.icon}
                      </div>
                      <span className="absolute -top-1.5 -right-3 lg:-top-1 lg:-right-2 px-1 py-0.5 rounded text-[6px] lg:text-[5px] font-bold bg-white text-orange-500 animate-pulse">
                        HOT
                      </span>
                    </div>
                    <span className="text-[9px] lg:text-xs font-bold text-white">{item.label}</span>
                  </div>
                </button>
              );
            }
            
            return (
              <button
                key={index}
                onClick={() => handleNavClick(item)}
                className={`relative flex flex-col lg:flex-row items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-1.5 rounded-xl min-w-[50px] lg:min-w-0 transition-all duration-300 ease-out ${
                  isActive 
                    ? 'text-primary scale-105 lg:scale-100 lg:bg-primary/10' 
                    : 'text-muted-foreground hover:text-foreground active:scale-95 lg:hover:bg-muted/50'
                }`}
              >
                {/* Mobile active indicator */}
                {isActive && (
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary transition-all duration-300 animate-fade-in lg:hidden" />
                )}
                
                {/* Mobile icon wrapper */}
                <div className={`p-1.5 lg:p-0 rounded-lg transition-all duration-300 ease-out lg:bg-transparent ${
                  isActive 
                    ? 'bg-primary/15 shadow-sm shadow-primary/20 lg:shadow-none' 
                    : 'hover:bg-muted/50 lg:hover:bg-transparent'
                }`}>
                  <div className={`transition-transform duration-200 ${isActive ? 'scale-110 lg:scale-100' : ''}`}>
                    {item.icon}
                  </div>
                </div>
                <span className={`text-[10px] lg:text-xs font-medium transition-all duration-200 ${
                  isActive ? 'font-semibold' : ''
                }`}>{item.label}</span>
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
