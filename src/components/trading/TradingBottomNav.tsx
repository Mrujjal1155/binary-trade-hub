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
    { icon: <Home className="w-5 h-5" />, label: 'Home', path: '/dashboard' },
    { icon: <Users className="w-5 h-5" />, label: 'Copy', path: '/copy-trading', isHighlighted: true },
    { icon: <MessageCircleQuestion className="w-5 h-5" />, label: 'Help', path: '/support' },
    { icon: <User className="w-5 h-5" />, label: 'Profile', path: '/profile' },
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
            const isHighlighted = item.isHighlighted;
            
            if (isHighlighted) {
              return (
                <button
                  key={index}
                  onClick={() => handleNavClick(item)}
                  className="relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl transition-all duration-300 ease-out hover:scale-105 active:scale-95"
                >
                  {/* Glow effect */}
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-orange-500/20 to-amber-500/20 blur-sm" />
                  
                  <div className="relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 shadow-lg shadow-orange-500/30">
                    <div className="relative">
                      <div className="text-white">
                        {item.icon}
                      </div>
                      <span className="absolute -top-1.5 -right-3 px-1 py-0.5 rounded text-[6px] font-bold bg-white text-orange-500 animate-pulse">
                        HOT
                      </span>
                    </div>
                    <span className="text-[9px] font-bold text-white">{item.label}</span>
                  </div>
                </button>
              );
            }
            
            return (
              <button
                key={index}
                onClick={() => handleNavClick(item)}
                className={`relative flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl min-w-[50px] transition-all duration-300 ease-out ${
                  isActive 
                    ? 'text-primary scale-105' 
                    : 'text-muted-foreground hover:text-foreground active:scale-95'
                }`}
              >
                {isActive && (
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary transition-all duration-300 animate-fade-in" />
                )}
                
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
