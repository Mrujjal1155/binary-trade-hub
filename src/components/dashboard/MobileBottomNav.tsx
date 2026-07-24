import React, { useState, useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, TrendingUp, Wallet, User, MoreHorizontal, MessageCircle, LogOut } from 'lucide-react';
import MoreMenuDrawer from '@/components/trading/MoreMenuDrawer';
import { useAuth } from '@/contexts/AuthContext';
import { preloadRoute } from '@/lib/routePreloader';

const allNavItems = [
  { icon: Home, label: 'Home', path: '/dashboard', allowBlocked: false },
  { icon: TrendingUp, label: 'Trade', path: '/trading', allowBlocked: false },
  { icon: Wallet, label: 'Wallet', path: '/wallet', allowBlocked: true },
  { icon: User, label: 'Profile', path: '/profile', allowBlocked: false },
  { icon: MessageCircle, label: 'Support', path: '/support', allowBlocked: true },
] as const;

const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, logout } = useAuth();
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const isBlocked = profile?.is_blocked;

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/');
  }, [logout, navigate]);

  const navItems = useMemo(() => {
    if (isBlocked) {
      return allNavItems.filter(item => item.allowBlocked);
    }
    return allNavItems.filter(item => item.label !== 'Support');
  }, [isBlocked]);

  const openMore = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setShowMoreMenu(true);
  }, []);

  const closeMore = useCallback(() => setShowMoreMenu(false), []);

  return (
    <>
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-[9999] bg-card/90 backdrop-blur-2xl border-t border-border/15 pb-safe">
        <div className="flex items-center justify-around py-1 px-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const isTrading = item.label === 'Trade';
            return (
              <Link
                key={item.label}
                to={item.path}
                onPointerDown={() => preloadRoute(item.path)}
                onTouchStart={() => preloadRoute(item.path)}
                onClick={(e) => e.stopPropagation()}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] no-underline active:scale-95 transition-all relative ${
                  isActive ? 'text-primary' : 'text-foreground/50'
                }`}
              >
                {isActive && (
                  <div className="absolute -top-0 w-8 h-0.5 rounded-full bg-primary shadow-[0_0_6px_hsl(var(--primary)/0.5)]" />
                )}
                <div className={`p-1.5 rounded-xl transition-colors ${
                  isTrading && isActive ? 'bg-primary/15 shadow-sm shadow-primary/10' : 
                  isActive ? 'bg-primary/10' : ''
                }`}>
                  <item.icon className={`w-5 h-5 ${isTrading && isActive ? 'text-primary' : ''}`} />
                </div>
                <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
              </Link>
            );
          })}

          {!isBlocked && (
            <button
              type="button"
              onClick={openMore}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] text-foreground/50 active:scale-95 transition-all"
            >
              <div className="p-1.5 rounded-xl">
                <MoreHorizontal className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium">More</span>
            </button>
          )}

          {isBlocked && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] text-destructive active:scale-95 transition-all"
            >
              <div className="p-1.5 rounded-xl">
                <LogOut className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium">Logout</span>
            </button>
          )}
        </div>
      </nav>

      <MoreMenuDrawer open={showMoreMenu} onClose={closeMore} />
    </>
  );
};

export default React.memo(MobileBottomNav);
