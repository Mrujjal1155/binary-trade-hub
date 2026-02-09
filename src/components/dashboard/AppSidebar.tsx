import React, { useState, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  TrendingUp, 
  BarChart3,
  History, 
  User, 
  Wallet,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  CircleDollarSign,
  Settings,
  Share2,
  Users,
  Trophy,
  Home,
  MoreHorizontal,
  MessageCircleQuestion
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useDemoMode } from '@/contexts/DemoModeContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';
import MoreMenuDrawer from '@/components/trading/MoreMenuDrawer';

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user, logout, wallet } = useAuth();
  const { isDemo, setIsDemo } = useDemoMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const { data: features } = useFeatureToggles();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';

  // Filter menu items based on feature toggles
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', enabled: true },
    { icon: TrendingUp, label: 'Trade', path: '/trading', enabled: true },
    { icon: BarChart3, label: 'Markets', path: '/market', enabled: features?.market !== false },
    { icon: Wallet, label: 'Wallet', path: '/wallet', enabled: true },
    { icon: Trophy, label: 'Tournaments', path: '/tournaments', enabled: features?.tournaments_enabled !== false },
    { icon: Users, label: 'Copy Trading', path: '/copy-trading', enabled: features?.copy_trading_enabled !== false },
    { icon: Share2, label: 'Referral', path: '/referral', enabled: true },
    { icon: History, label: 'History', path: '/history', enabled: true },
    { icon: User, label: 'Profile', path: '/profile', enabled: true },
    { icon: Settings, label: 'Settings', path: '/settings', enabled: true },
  ].filter(item => item.enabled);

  // Bottom nav items for mobile
  const bottomNavItems: Array<{ icon: typeof Home; label: string; path?: string; action?: 'more' }> = [
    { icon: Home, label: 'Home', path: '/dashboard' },
    { icon: TrendingUp, label: 'Trade', path: '/trading' },
    { icon: Wallet, label: 'Wallet', path: '/wallet' },
    { icon: User, label: 'Profile', path: '/profile' },
    { icon: MoreHorizontal, label: 'More', action: 'more' },
  ];

  const NavContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`h-16 flex items-center ${collapsed && !isMobile ? 'justify-center' : 'justify-between'} px-4 border-b border-border/30`}>
        {(!collapsed || isMobile) && (
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
              <TrendingUp className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-foreground text-lg tracking-tight">Bitoria</span>
          </Link>
        )}
        {collapsed && !isMobile && (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-primary-foreground" />
          </div>
        )}
        {!isMobile && (
          <button
            onClick={onToggle}
            className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User Info with Account Switcher */}
      {(!collapsed || isMobile) && user && (
        <div className="p-4 border-b border-border/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center ring-2 ring-primary/20">
              <span className="text-sm font-bold text-primary">{displayName.charAt(0).toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-foreground truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
          
          {/* Account Switcher */}
          <div className="space-y-1.5">
            <button
              onClick={() => setIsDemo(true)}
              className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                isDemo 
                  ? 'bg-blue-500/15 border border-blue-500/30 shadow-sm shadow-blue-500/10' 
                  : 'bg-muted/30 hover:bg-muted/50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`} />
                <span className={`text-xs font-medium ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`}>
                  Demo
                </span>
              </div>
              <span className={`font-bold font-mono text-sm ${isDemo ? 'text-blue-400' : 'text-muted-foreground'}`}>
                ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </button>
            
            <button
              onClick={() => setIsDemo(false)}
              className={`w-full p-2.5 rounded-xl flex items-center justify-between transition-all duration-200 ${
                !isDemo 
                  ? 'bg-emerald-500/15 border border-emerald-500/30 shadow-sm shadow-emerald-500/10' 
                  : 'bg-muted/30 hover:bg-muted/50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                <CircleDollarSign className={`w-4 h-4 ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                <span className={`text-xs font-medium ${!isDemo ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                  Live
                </span>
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
              onClick={isMobile ? () => setMobileOpen(false) : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 no-underline group ${
                isActive 
                  ? 'bg-primary/15 text-primary shadow-sm' 
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              } ${collapsed && !isMobile ? 'justify-center' : ''}`}
            >
              <item.icon className={`w-[18px] h-[18px] flex-shrink-0 transition-transform duration-200 ${isActive ? '' : 'group-hover:scale-110'}`} />
              {(!collapsed || isMobile) && (
                <span className={`text-sm ${isActive ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
              )}
              {isActive && (!collapsed || isMobile) && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-border/30">
        <Button
          variant="ghost"
          onClick={() => {
            logout();
            isMobile && setMobileOpen(false);
          }}
          className={`w-full gap-3 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 rounded-xl ${
            collapsed && !isMobile ? 'justify-center px-3' : 'justify-start'
          }`}
        >
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
          {(!collapsed || isMobile) && <span className="text-sm">Logout</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block fixed left-0 top-0 h-full bg-card/95 backdrop-blur-xl border-r border-border/30 transition-all duration-300 z-40 ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        <NavContent />
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-b border-border/30">
        <div className="flex items-center justify-between px-4 py-3">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button className="p-2 rounded-xl bg-muted/50 touch-target hover:bg-muted/80 transition-colors">
                <Menu className="w-5 h-5 text-foreground" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-card/95 backdrop-blur-xl border-r border-border/30">
              <NavContent isMobile />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-foreground">Bitoria</span>
          </div>

          <BalanceSwitcher compact />
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-xl border-t border-border/30 pb-safe">
        <div className="flex items-center justify-around py-1.5 px-2">
          {bottomNavItems.map((item) => {
            if (item.action === 'more') {
              return (
                <button
                  key={item.label}
                  onClick={() => setShowMoreMenu(true)}
                  className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] text-muted-foreground active:scale-95 transition-all"
                >
                  <div className="p-1 rounded-lg">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-medium">{item.label}</span>
                </button>
              );
            }

            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.label}
                to={item.path!}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl min-w-[56px] no-underline active:scale-95 transition-all ${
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
        </div>
      </nav>

      <MoreMenuDrawer open={showMoreMenu} onClose={() => setShowMoreMenu(false)} />
    </>
  );
};

export default AppSidebar;
