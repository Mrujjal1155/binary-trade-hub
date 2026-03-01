import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, TrendingUp, BarChart3, History, User, Wallet,
  LogOut, ChevronLeft, ChevronRight, Sparkles, CircleDollarSign,
  Settings, Share2, Users, Trophy, ArrowLeftRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Button } from '@/components/ui/button';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useBranding } from '@/hooks/useBranding';
import MobileBottomNav from './MobileBottomNav';
import MobileHeader from './MobileHeader';

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const { profile, user, logout, wallet } = useAuth();
  const { isDemo, setIsDemo } = useDemoMode();
  const { data: features } = useFeatureToggles();
  const { branding } = useBranding();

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

  const sidebarNavContent = (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* User Info with Account Switcher */}
      {user && (
        <div className="p-4 border-b border-border/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center ring-2 ring-primary/20 overflow-hidden">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-bold text-primary">{displayName.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-foreground truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
            <button
              onClick={() => logout()}
              className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors shrink-0"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            <button onClick={() => setIsDemo(true)} className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${isDemo ? 'bg-blue-500/15 border border-blue-500/30 shadow-sm shadow-blue-500/10' : 'bg-muted/30 hover:bg-muted/50 border border-transparent'}`}>
              <div className="flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`} />
                <span className={`text-xs font-medium ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`}>Demo</span>
              </div>
              <span className={`font-bold font-mono text-sm ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`}>
                ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </button>
            <button onClick={() => setIsDemo(false)} className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${!isDemo ? 'bg-emerald-500/15 border border-emerald-500/30 shadow-sm shadow-emerald-500/10' : 'bg-muted/30 hover:bg-muted/50 border border-transparent'}`}>
              <div className="flex items-center gap-2">
                <CircleDollarSign className={`w-4 h-4 ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                <span className={`text-xs font-medium ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`}>Live</span>
              </div>
              <span className={`font-bold font-mono text-sm ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                ${(wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 no-underline group ${
                isActive ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <item.icon className={`w-[18px] h-[18px] flex-shrink-0 transition-transform duration-200 ${isActive ? 'text-primary' : 'text-foreground/60 group-hover:scale-110'}`} />
              <span className={`text-sm ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
              {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>



      {/* Logout */}
      <div className="p-3 border-t border-border/30">
        <Button variant="ghost" onClick={() => logout()} className="w-full gap-3 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 rounded-xl justify-start">
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
          <span className="text-sm">Logout</span>
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block fixed left-0 top-0 h-full bg-card/95 backdrop-blur-xl border-r border-border/30 transition-all duration-300 z-40 ${collapsed ? 'w-16' : 'w-64'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={`h-16 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 border-b border-border/30`}>
            {!collapsed && (
              <Link to="/" className="flex items-center gap-2.5">
                {branding.logoUrl ? (
                  <img src={branding.logoUrl} alt={branding.siteName} className="w-9 h-9 rounded-xl object-contain" />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                    <TrendingUp className="w-5 h-5 text-primary-foreground" />
                  </div>
                )}
                <span className="font-bold text-foreground text-lg tracking-tight">{branding.siteName}</span>
              </Link>
            )}
            {collapsed && (
              branding.logoUrl ? (
                <img src={branding.logoUrl} alt={branding.siteName} className="w-9 h-9 rounded-xl object-contain" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-primary-foreground" />
                </div>
              )
            )}
            <button onClick={onToggle} className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground transition-colors">
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Desktop User Info */}
          {!collapsed && user && (
            <div className="p-4 border-b border-border/30">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center ring-2 ring-primary/20 overflow-hidden">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-primary">{displayName.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">{displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
              </div>
              <div className="space-y-1.5">
                <button onClick={() => setIsDemo(true)} className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${isDemo ? 'bg-blue-500/15 border border-blue-500/30' : 'bg-muted/30 hover:bg-muted/50 border border-transparent'}`}>
                  <div className="flex items-center gap-2">
                    <Sparkles className={`w-4 h-4 ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`} />
                    <span className={`text-xs font-medium ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`}>Demo</span>
                  </div>
                  <span className={`font-bold font-mono text-sm ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`}>
                    ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </button>
                <button onClick={() => setIsDemo(false)} className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${!isDemo ? 'bg-emerald-500/15 border border-emerald-500/30' : 'bg-muted/30 hover:bg-muted/50 border border-transparent'}`}>
                  <div className="flex items-center gap-2">
                    <CircleDollarSign className={`w-4 h-4 ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                    <span className={`text-xs font-medium ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`}>Live</span>
                  </div>
                  <span className={`font-bold font-mono text-sm ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                    ${(wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Desktop Navigation */}
          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 no-underline group ${
                    isActive ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <item.icon className={`w-[18px] h-[18px] flex-shrink-0 transition-transform duration-200 ${isActive ? 'text-primary' : 'text-foreground/60 group-hover:scale-110'}`} />
                  {!collapsed && <span className={`text-sm ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>}
                  {isActive && !collapsed && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Logout */}

          {/* Desktop Logout */}
          <div className="p-3 border-t border-border/30">
            <Button variant="ghost" onClick={() => logout()} className={`w-full gap-3 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 rounded-xl ${collapsed ? 'justify-center px-3' : 'justify-start'}`}>
              <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
              {!collapsed && <span className="text-sm">Logout</span>}
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <MobileHeader sidebarContent={sidebarNavContent} />

      {/* Mobile Bottom Navigation - Isolated component */}
      <MobileBottomNav />
    </>
  );
};

// Mini leaderboard widget for mobile sidebar
const MobileLeaderboardWidget: React.FC = () => {
  const { data: entries } = useLeaderboard('daily');
  const top3 = (entries || []).slice(0, 3);

  if (top3.length === 0) return null;

  const rankColors = ['text-yellow-400', 'text-slate-400', 'text-amber-600'];

  return (
    <div className="mx-3 mb-3 p-3 rounded-xl bg-muted/30 border border-border/30">
      <Link to="/top" className="flex items-center gap-2 mb-3 no-underline group">
        <Trophy className="w-4 h-4 text-yellow-400" />
        <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">Top Traders</span>
        <ChevronRight className="w-3 h-3 text-muted-foreground ml-auto group-hover:translate-x-0.5 transition-transform" />
      </Link>
      <div className="space-y-2">
        {top3.map((entry, i) => (
          <div key={entry.id} className="flex items-center gap-2.5">
            <span className={`text-xs font-bold ${rankColors[i]}`}>#{i + 1}</span>
            <div className="relative flex-shrink-0">
              {entry.avatar_url ? (
                <img src={entry.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-[9px] font-bold text-primary">{entry.avatar_initials}</span>
                </div>
              )}
              {entry.country_code && (
                <img src={`https://flagcdn.com/16x12/${entry.country_code.toLowerCase()}.png`} alt="" className="absolute -bottom-0.5 -right-0.5 w-3.5 h-2.5 rounded-[2px] border border-background" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs text-foreground truncate block">{entry.username}</span>
              <span className="text-[10px] text-muted-foreground">WR: {entry.win_rate.toFixed(0)}%</span>
            </div>
            <span className="text-[11px] font-mono font-semibold text-emerald-400">${entry.profit.toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Mini leaderboard widget for desktop sidebar bottom
const DesktopLeaderboardWidget: React.FC<{ collapsed: boolean }> = ({ collapsed }) => {
  const { data: entries } = useLeaderboard('daily');
  const top3 = (entries || []).slice(0, 3);

  if (top3.length === 0) return null;

  const rankColors: Record<number, string> = {
    0: 'from-yellow-500 to-amber-400',
    1: 'from-gray-400 to-gray-300',
    2: 'from-amber-700 to-amber-600',
  };

  if (collapsed) {
    return (
      <Link to="/top" className="p-3 border-t border-border/30 flex justify-center no-underline group">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-yellow-500/20 to-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
          <Trophy className="w-4 h-4 text-yellow-400" />
        </div>
      </Link>
    );
  }

  return (
    <div className="border-t border-border/30 p-3">
      <Link to="/top" className="flex items-center gap-2 mb-2.5 no-underline group">
        <Trophy className="w-4 h-4 text-yellow-400" />
        <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">Leaderboard</span>
        <ChevronRight className="w-3 h-3 text-muted-foreground ml-auto group-hover:translate-x-0.5 transition-transform" />
      </Link>
      <div className="space-y-1.5">
        {top3.map((entry, i) => (
          <div key={entry.id} className="flex items-center gap-2">
            <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${rankColors[i]} flex items-center justify-center flex-shrink-0`}>
              <span className="text-[9px] font-bold text-white">{i + 1}</span>
            </div>
            <div className="relative flex-shrink-0">
              {entry.avatar_url ? (
                <img src={entry.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-[8px] font-bold text-primary">{entry.avatar_initials}</span>
                </div>
              )}
              {entry.country_code && (
                <img src={`https://flagcdn.com/16x12/${entry.country_code.toLowerCase()}.png`} alt="" className="absolute -bottom-0.5 -right-0.5 w-3 h-2 rounded-[1px] border border-background" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs text-muted-foreground truncate block">{entry.username}</span>
              <span className="text-[9px] text-muted-foreground/70">WR: {entry.win_rate.toFixed(0)}%</span>
            </div>
            <span className="text-[10px] font-mono font-semibold text-emerald-400">${entry.profit.toFixed(0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AppSidebar;
