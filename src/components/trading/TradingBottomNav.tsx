import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BarChart3, HelpCircle, User, Trophy, MoreHorizontal } from 'lucide-react';
import MoreMenuDrawer from './MoreMenuDrawer';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  path?: string;
  action?: 'more';
  badge?: number;
}

const TradingBottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const navItems: NavItem[] = [
    { icon: <BarChart3 className="w-5 h-5" />, label: 'Chart', path: '/trading' },
    { icon: <HelpCircle className="w-5 h-5" />, label: 'Help', path: '/help' },
    { icon: <User className="w-5 h-5" />, label: 'Profile', path: '/dashboard' },
    { icon: <Trophy className="w-5 h-5" />, label: 'Tournaments', path: '/tournaments', badge: 3 },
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
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border/50 pb-safe lg:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map((item, index) => {
            const isActive = item.path && location.pathname === item.path;
            return (
              <button
                key={index}
                onClick={() => handleNavClick(item)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors min-w-[64px] ${
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge && (
                    <span className="absolute -top-1 -right-2 w-4 h-4 flex items-center justify-center rounded-full bg-destructive text-white text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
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
