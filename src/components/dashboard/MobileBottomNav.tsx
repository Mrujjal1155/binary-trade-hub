import React, { useState, useCallback, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, TrendingUp, Wallet, User, MoreHorizontal, MessageCircle, LogOut } from 'lucide-react';
import MoreMenuDrawer from '@/components/trading/MoreMenuDrawer';
import { useAuth } from '@/contexts/AuthContext';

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
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-[9999] bg-card/95 backdrop-blur-xl border-t border-border/30 pb-safe">
        <div className="flex items-center justify-around py-1.5 px-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.label}
                to={item.path}
                onClick={(e) => e.stopPropagation()}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] no-underline active:scale-95 transition-all relative ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {isActive && (
                  <div className="absolute -top-0 w-8 h-0.5 rounded-full bg-primary" />
                )}
                <div className={`p-1 rounded-lg ${isActive ? 'bg-primary/15' : ''}`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
              </Link>
            );
          })}

          {/* More button - hide for blocked users */}
          {!isBlocked && (
            <button
              type="button"
              onClick={openMore}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] text-muted-foreground active:scale-95 transition-all"
            >
              <div className="p-1 rounded-lg">
                <MoreHorizontal className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium">More</span>
            </button>
          )}

          {/* Logout button for blocked users */}
          {isBlocked && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] text-destructive active:scale-95 transition-all"
            >
              <div className="p-1 rounded-lg">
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
