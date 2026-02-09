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
  Trophy
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, user, logout, wallet } = useAuth();
  const { isDemo, setIsDemo } = useTrading();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: features } = useFeatureToggles();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';

  // Stable navigation handler that closes mobile sheet first, then navigates
  const handleNavigation = useCallback((path: string, isMobile: boolean) => {
    if (isMobile) {
      setMobileOpen(false);
      // Small delay to let sheet close animation start before navigation
      setTimeout(() => {
        navigate(path);
      }, 50);
    } else {
      navigate(path);
    }
  }, [navigate]);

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

  const NavContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`h-16 flex items-center ${collapsed && !isMobile ? 'justify-center' : 'justify-between'} px-4 border-b border-sidebar-border`}>
        {(!collapsed || isMobile) && (
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <span className="font-bold text-sidebar-foreground">BinaryTrader</span>
          </Link>
        )}
        {!isMobile && (
          <button
            onClick={onToggle}
            className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User Info with Account Switcher */}
      {(!collapsed || isMobile) && user && (
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-sidebar-foreground truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
          
          {/* Account Switcher in Sidebar */}
          <div className="mt-3 space-y-2">
            {/* Demo Account */}
            <button
              onClick={() => setIsDemo(true)}
              className={`w-full p-2.5 rounded-lg flex items-center justify-between transition-all ${
                isDemo 
                  ? 'bg-primary/20 border border-primary/30' 
                  : 'bg-secondary/30 hover:bg-secondary/50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${isDemo ? 'text-primary' : 'text-muted-foreground'}`} />
                <span className={`text-xs font-medium ${isDemo ? 'text-primary' : 'text-muted-foreground'}`}>
                  Demo Account
                </span>
              </div>
              <span className={`font-bold font-mono text-sm ${isDemo ? 'text-primary' : 'text-muted-foreground'}`}>
                ${(wallet?.demo_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </button>
            
            {/* Real Account */}
            <button
              onClick={() => setIsDemo(false)}
              className={`w-full p-2.5 rounded-lg flex items-center justify-between transition-all ${
                !isDemo 
                  ? 'bg-success/20 border border-success/30' 
                  : 'bg-secondary/30 hover:bg-secondary/50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                <CircleDollarSign className={`w-4 h-4 ${!isDemo ? 'text-success' : 'text-muted-foreground'}`} />
                <span className={`text-xs font-medium ${!isDemo ? 'text-success' : 'text-muted-foreground'}`}>
                  Live Account
                </span>
              </div>
              <span className={`font-bold font-mono text-sm ${!isDemo ? 'text-success' : 'text-muted-foreground'}`}>
                ${(wallet?.real_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleNavigation(item.path, isMobile);
              }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 ${
                isActive 
                  ? 'bg-primary text-primary-foreground' 
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
              } ${collapsed && !isMobile ? 'justify-center' : ''}`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || isMobile) && <span className="text-sm font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          onClick={() => {
            logout();
            isMobile && setMobileOpen(false);
          }}
          className={`w-full gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 ${
            collapsed && !isMobile ? 'justify-center px-3' : 'justify-start'
          }`}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block fixed left-0 top-0 h-full bg-sidebar border-r border-sidebar-border transition-all duration-300 z-40 ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        <NavContent />
      </aside>

      {/* Mobile Header with Hamburger */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button className="p-2 rounded-lg bg-secondary/50 touch-target">
                <Menu className="w-5 h-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-sidebar">
              <NavContent isMobile />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground">BinaryTrader</span>
          </div>

          {/* Balance Switcher for Mobile */}
          <BalanceSwitcher compact />
        </div>
      </header>
    </>
  );
};

export default AppSidebar;
