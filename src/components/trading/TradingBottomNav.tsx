import React, { useState, useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, MessageCircleQuestion, User, MoreHorizontal, Users, Wallet, LogOut } from 'lucide-react';
import MoreMenuDrawer from './MoreMenuDrawer';
import { useAuth } from '@/contexts/AuthContext';
import { preloadRoute } from '@/lib/routePreloader';

interface NavItemConfig {
  icon: React.ReactNode;
  label: string;
  path?: string;
  action?: 'more' | 'logout';
  isHighlighted?: boolean;
}

const navItemsConfig: Omit<NavItemConfig, 'icon'>[] = [
  { label: 'Home', path: '/dashboard' },
  { label: 'Copy', path: '/copy-trading', isHighlighted: true },
  { label: 'Help', path: '/support' },
  { label: 'Profile', path: '/profile' },
  { label: 'More', action: 'more' },
];

const blockedNavConfig: Omit<NavItemConfig, 'icon'>[] = [
  { label: 'Wallet', path: '/wallet' },
  { label: 'Help', path: '/support' },
  { label: 'Logout', action: 'logout' as any },
];

const TradingBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, logout } = useAuth();
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const isBlocked = profile?.is_blocked;

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/');
  }, [logout, navigate]);

  const openMoreMenu = useCallback(() => {
    setShowMoreMenu(true);
  }, []);

  const activeConfig = isBlocked ? blockedNavConfig : navItemsConfig;

  const icons: Record<string, React.ReactNode> = {
    Home: <Home key="home" className="w-5 h-5 lg:w-4 lg:h-4" />,
    Copy: <Users key="users" className="w-5 h-5 lg:w-4 lg:h-4" />,
    Help: <MessageCircleQuestion key="help" className="w-5 h-5 lg:w-4 lg:h-4" />,
    Profile: <User key="user" className="w-5 h-5 lg:w-4 lg:h-4" />,
    More: <MoreHorizontal key="more" className="w-5 h-5 lg:w-4 lg:h-4" />,
    Wallet: <Wallet key="wallet" className="w-5 h-5 lg:w-4 lg:h-4" />,
    Logout: <LogOut key="logout" className="w-5 h-5 lg:w-4 lg:h-4" />,
  };

  return (
    <>
      <div className="bg-card/60 backdrop-blur-2xl border-t border-border/10 lg:border-t-0 lg:border-b lg:bg-transparent">
        <div className="flex items-center justify-around py-2 lg:py-1 lg:justify-center lg:gap-2">
          {activeConfig.map((item) => {
            const isActive = item.path && location.pathname === item.path;
            const icon = icons[item.label] || <Home className="w-5 h-5" />;

            // Highlighted item (Copy Trading)
            if (item.isHighlighted && item.path) {
              const itemPath = item.path;
              return (
                <Link
                  key={item.label}
                  to={itemPath}
                  onPointerDown={() => preloadRoute(itemPath)}
                  onTouchStart={() => preloadRoute(itemPath)}
                  onMouseEnter={() => preloadRoute(itemPath)}
                  onFocus={() => preloadRoute(itemPath)}
                  className="relative flex flex-col lg:flex-row items-center gap-0.5 lg:gap-1.5 px-2 lg:px-3 py-1 rounded-xl no-underline"
                >
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-orange-500/15 to-amber-500/15 blur-sm pointer-events-none" />
                  <div className="relative flex flex-col lg:flex-row items-center gap-0.5 lg:gap-1.5 px-2 lg:px-3 py-1 lg:py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 shadow-lg shadow-orange-500/20 pointer-events-none">
                    <div className="relative">
                      <div className="text-white">{icon}</div>
                      <span className="absolute -top-1.5 -right-3 lg:-top-1 lg:-right-2 px-1 py-0.5 rounded text-[6px] lg:text-[5px] font-bold bg-white text-orange-500 animate-pulse">
                        HOT
                      </span>
                    </div>
                    <span className="text-[9px] lg:text-xs font-bold text-white">{item.label}</span>
                  </div>
                </Link>
              );
            }

            // Logout button
            if (item.action === 'logout') {
              return (
                <button
                  key={item.label}
                  onClick={handleLogout}
                  type="button"
                  className="relative flex flex-col lg:flex-row items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-1.5 rounded-xl min-w-[50px] lg:min-w-0 text-destructive cursor-pointer"
                >
                  <div className="p-1.5 lg:p-0 rounded-lg">{icon}</div>
                  <span className="text-[10px] lg:text-xs font-medium">{item.label}</span>
                </button>
              );
            }

            // "More" button
            if (item.action === 'more') {
              return (
                <button
                  key={item.label}
                  onClick={openMoreMenu}
                  type="button"
                  className="relative flex flex-col lg:flex-row items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-1.5 rounded-xl min-w-[50px] lg:min-w-0 text-foreground/50 hover:text-foreground lg:hover:bg-muted/20 cursor-pointer"
                >
                  <div className="p-1.5 lg:p-0 rounded-lg">{icon}</div>
                  <span className="text-[10px] lg:text-xs font-medium">{item.label}</span>
                </button>
              );
            }

            // Regular nav items
            return (
              <Link
                key={item.label}
                to={item.path || '/'}
                onPointerDown={() => preloadRoute(item.path || '/')}
                onTouchStart={() => preloadRoute(item.path || '/')}
                onMouseEnter={() => preloadRoute(item.path || '/')}
                onFocus={() => preloadRoute(item.path || '/')}
                className={`relative flex flex-col lg:flex-row items-center gap-1 lg:gap-1.5 px-3 lg:px-4 py-1.5 rounded-xl min-w-[50px] lg:min-w-0 no-underline ${
                  isActive
                    ? 'text-primary lg:bg-primary/10'
                    : 'text-foreground/50 hover:text-foreground lg:hover:bg-muted/20'
                }`}
              >
                {isActive && (
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-primary lg:hidden pointer-events-none" />
                )}
                <div className={`p-1.5 lg:p-0 rounded-lg ${isActive ? 'bg-primary/10 lg:bg-transparent' : ''}`}>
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
