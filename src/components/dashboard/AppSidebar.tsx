import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, TrendingUp, BarChart3, History, User, Wallet,
  LogOut, ChevronsLeft, ChevronsRight, ChevronRight,
  Settings, Share2, Users, Trophy, ArrowLeftRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useBranding } from '@/hooks/useBranding';
import MobileBottomNav from './MobileBottomNav';
import MobileHeader from './MobileHeader';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { preloadRoute } from '@/lib/routePreloader';

const PersistentSidebarContext = React.createContext(false);

export const PersistentSidebarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <PersistentSidebarContext.Provider value={true}>{children}</PersistentSidebarContext.Provider>
);

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  persistent?: boolean;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, onToggle, persistent = false }) => {
  const isInsidePersistentShell = React.useContext(PersistentSidebarContext);
  const location = useLocation();
  const { profile, user, logout } = useAuth();
  const { data: features } = useFeatureToggles();
  const { branding } = useBranding();

  if (isInsidePersistentShell && !persistent) {
    return null;
  }

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const isBlocked = profile?.is_blocked;

  const allMenuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', enabled: true, allowBlocked: false },
    { icon: TrendingUp, label: 'Trade', path: '/trading', enabled: true, allowBlocked: false },
    { icon: BarChart3, label: 'Markets', path: '/market', enabled: features?.market !== false, allowBlocked: false },
    { icon: Wallet, label: 'Wallet', path: '/wallet', enabled: true, allowBlocked: true },
    { icon: Trophy, label: 'Tournaments', path: '/tournaments', enabled: features?.tournaments_enabled !== false, allowBlocked: false },
    { icon: Users, label: 'Copy Trading', path: '/copy-trading', enabled: features?.copy_trading_enabled !== false, allowBlocked: false },
    { icon: Share2, label: 'Referral', path: '/referral', enabled: true, allowBlocked: false },
    { icon: History, label: 'Trade History', path: '/history', enabled: true, allowBlocked: false },
    { icon: ArrowLeftRight, label: 'Transactions', path: '/transactions', enabled: true, allowBlocked: false },
    { icon: User, label: 'Profile', path: '/profile', enabled: true, allowBlocked: false },
    { icon: Settings, label: 'Settings', path: '/settings', enabled: true, allowBlocked: false },
  ];

  const menuItems = allMenuItems.filter(item => item.enabled && (!isBlocked || item.allowBlocked));

  const NavItem: React.FC<{ item: typeof menuItems[number]; showLabel: boolean }> = ({ item, showLabel }) => {
    const isActive = location.pathname === item.path;
    const link = (
      <Link
        to={item.path}
        onPointerDown={() => preloadRoute(item.path)}
        onMouseEnter={() => preloadRoute(item.path)}
        onFocus={() => preloadRoute(item.path)}
        className={`relative w-full flex items-center gap-3 h-9 px-3 rounded-md transition-colors no-underline group ${
          isActive
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
        } ${!showLabel ? 'justify-center px-0' : ''}`}
      >
        {isActive && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-sm bg-primary" />
        )}
        <item.icon
          className={`w-[17px] h-[17px] flex-shrink-0 ${
            isActive ? 'text-primary' : 'text-foreground/55 group-hover:text-foreground'
          }`}
          strokeWidth={isActive ? 2.25 : 1.9}
        />
        {showLabel && (
          <span className={`text-[13px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
            {item.label}
          </span>
        )}
      </Link>
    );

    if (showLabel) return link;
    return (
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" className="text-xs font-medium">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  };

  const renderNavItems = (showLabel: boolean) => (
    <>
      {menuItems.map((item) => (
        <NavItem key={item.path} item={item} showLabel={showLabel} />
      ))}
    </>
  );

  const Logo: React.FC<{ compact?: boolean }> = ({ compact }) => (
    <Link to="/" className="flex items-center no-underline min-w-0">
      {branding.logoUrl ? (
        <img src={branding.logoUrl} alt={branding.siteName} className={`${compact ? 'h-8' : 'h-10'} w-auto object-contain flex-shrink-0`} />
      ) : (
        <div className={`${compact ? 'w-8 h-8' : 'w-10 h-10'} rounded-md bg-primary flex items-center justify-center flex-shrink-0 shadow-sm shadow-primary/30`}>
          <TrendingUp className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
        </div>
      )}
    </Link>
  );

  const sidebarNavContent = (
    <div className="flex flex-col h-[calc(100dvh-56px)]">
      {user && (
        <div className="px-3 py-3 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-secondary flex items-center justify-center ring-1 ring-border overflow-hidden flex-shrink-0">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-primary">{displayName.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[13px] text-foreground truncate leading-tight">{displayName}</p>
              <p className="text-[11px] text-muted-foreground truncate leading-tight mt-0.5">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
        {renderNavItems(true)}
      </nav>

      <div className="p-2 border-t border-border/60">
        <button
          onClick={() => logout()}
          className="w-full flex items-center gap-3 h-9 px-3 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="w-[17px] h-[17px] flex-shrink-0" strokeWidth={1.9} />
          <span className="text-[13px] font-medium">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <TooltipProvider>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed left-0 top-0 h-full bg-sidebar border-r border-border transition-[width] duration-200 z-40 ${
          collapsed ? 'w-14' : 'w-60'
        }`}
      >
        {/* Logo bar */}
        <div className={`h-14 flex items-center border-b border-border ${collapsed ? 'justify-center px-2' : 'justify-between px-3'}`}>
          {!collapsed ? <Logo /> : <Logo compact />}
          {!collapsed && (
            <button
              onClick={onToggle}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapsed expand button */}
        {collapsed && (
          <button
            onClick={onToggle}
            aria-label="Expand sidebar"
            className="mx-auto my-2 p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        )}

        {/* Desktop User Info */}
        {!collapsed && user && (
          <div className="px-3 py-3 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-secondary flex items-center justify-center ring-1 ring-border overflow-hidden flex-shrink-0">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-bold text-primary">{displayName.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[13px] text-foreground truncate leading-tight">{displayName}</p>
                <p className="text-[11px] text-muted-foreground truncate leading-tight mt-0.5">{user.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className={`flex-1 py-2 space-y-0.5 overflow-y-auto ${collapsed ? 'px-1.5' : 'px-2'}`}>
          {renderNavItems(!collapsed)}
        </nav>

        {/* Logout */}
        <div className={`border-t border-border ${collapsed ? 'p-1.5' : 'p-2'}`}>
          {collapsed ? (
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <button
                  onClick={() => logout()}
                  className="w-full h-9 flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="w-[17px] h-[17px]" strokeWidth={1.9} />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs font-medium">Logout</TooltipContent>
            </Tooltip>
          ) : (
            <button
              onClick={() => logout()}
              className="w-full flex items-center gap-3 h-9 px-3 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-[17px] h-[17px] flex-shrink-0" strokeWidth={1.9} />
              <span className="text-[13px] font-medium">Logout</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile */}
      <MobileHeader sidebarContent={sidebarNavContent} />
      <MobileBottomNav />
    </TooltipProvider>
  );
};

// Kept for backward compatibility (unused after redesign)
export const MobileLeaderboardWidget: React.FC = () => {
  const { data: entries } = useLeaderboard('daily');
  const top3 = (entries || []).slice(0, 3);
  if (top3.length === 0) return null;
  const rankColors = ['text-yellow-400', 'text-slate-400', 'text-amber-600'];
  return (
    <div className="mx-3 mb-3 p-3 rounded-lg bg-secondary border border-border">
      <Link to="/top" className="flex items-center gap-2 mb-3 no-underline group">
        <Trophy className="w-4 h-4 text-yellow-400" />
        <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">Top Traders</span>
        <ChevronRight className="w-3 h-3 text-muted-foreground ml-auto" />
      </Link>
      <div className="space-y-2">
        {top3.map((entry, i) => (
          <div key={entry.id} className="flex items-center gap-2.5">
            <span className={`text-xs font-bold ${rankColors[i]}`}>#{i + 1}</span>
            <span className="text-xs text-foreground truncate flex-1">{entry.username}</span>
            <span className="text-[11px] font-mono font-semibold text-success">${entry.profit.toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AppSidebar;
