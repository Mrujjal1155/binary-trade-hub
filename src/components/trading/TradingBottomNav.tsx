import React, { useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, MessageCircleQuestion, User, MoreHorizontal, Users, TrendingUp } from 'lucide-react';
import MoreMenuDrawer from './MoreMenuDrawer';

interface NavItemConfig {
  icon: React.ReactNode;
  label: string;
  path?: string;
  action?: 'more';
  isHighlighted?: boolean;
}

const navItemsConfig: Omit<NavItemConfig, 'icon'>[] = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Trade', path: '/trading', isHighlighted: true },
  { label: 'Help', path: '/support' },
  { label: 'Profile', path: '/profile' },
  { label: 'More', action: 'more' },
];

const TradingBottomNav: React.FC = () => {
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const openMoreMenu = useCallback(() => {
    setShowMoreMenu(true);
  }, []);

  const icons = [
    <Home key="home" className="w-5 h-5 lg:w-4 lg:h-4" />,
    <TrendingUp key="trade" className="w-5 h-5 lg:w-4 lg:h-4" />,
    <MessageCircleQuestion key="help" className="w-5 h-5 lg:w-4 lg:h-4" />,
    <User key="user" className="w-5 h-5 lg:w-4 lg:h-4" />,
    <MoreHorizontal key="more" className="w-5 h-5 lg:w-4 lg:h-4" />,
  ];

  return (
    <>
      <div className="bg-card border-t border-border/50 lg:border-t-0 lg:border-b lg:bg-transparent">
        <div className="flex items-center justify-around py-2 lg:py-1 lg:justify-center lg:gap-2">
          {navItemsConfig.map((item, index) => {
            const isActive = item.path && location.pathname === item.path;
            const icon = icons[index];

            // Highlighted item (Copy Trading)
            if (item.isHighlighted && item.path) {
              const isTradeActive = item.path && location.pathname === item.path;
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className="relative flex flex-col items-center gap-0.5 px-3 py-1 no-underline -mt-3"
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg ${
                    isTradeActive 
                      ? 'bg-primary shadow-primary/40' 
                      : 'bg-primary/80 shadow-primary/20'
                  }`}>
                    <div className="text-white">{icon}</div>
                  </div>
                  <span className={`text-[9px] font-bold ${isTradeActive ? 'text-primary' : 'text-muted-foreground'}`}>{item.label}</span>
                </Link>
              );
            }

            // "More" button (not a link)
            if (item.action === 'more') {
              return (
                <button
                  key={item.label}
                  onClick={openMoreMenu}
                  type="button"
                  className="relative flex flex-col lg:flex-row items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-1.5 rounded-xl min-w-[50px] lg:min-w-0 text-muted-foreground hover:text-foreground lg:hover:bg-muted/50 cursor-pointer"
                >
                  <div className="p-1.5 lg:p-0 rounded-lg">{icon}</div>
                  <span className="text-[10px] lg:text-xs font-medium">{item.label}</span>
                </button>
              );
            }

            // Regular nav items - use Link for reliable navigation
            return (
              <Link
                key={item.label}
                to={item.path || '/'}
                className={`relative flex flex-col lg:flex-row items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-1.5 rounded-xl min-w-[50px] lg:min-w-0 no-underline ${
                  isActive
                    ? 'text-primary lg:bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground lg:hover:bg-muted/50'
                }`}
              >
                {isActive && (
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary lg:hidden pointer-events-none" />
                )}
                <div className={`p-1.5 lg:p-0 rounded-lg ${isActive ? 'bg-primary/15 lg:bg-transparent' : ''}`}>
                  {icon}
                </div>
                <span className={`text-[10px] lg:text-xs font-medium ${isActive ? 'font-semibold' : ''}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      <MoreMenuDrawer open={showMoreMenu} onClose={() => setShowMoreMenu(false)} />
    </>
  );
};

export default React.memo(TradingBottomNav);
