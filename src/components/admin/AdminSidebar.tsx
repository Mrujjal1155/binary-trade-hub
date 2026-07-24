import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, 
  Users, 
  TrendingUp, 
  BarChart3,
  Settings,
  Shield,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  ToggleLeft,
  Zap,
  Wallet,
  Crown,
  CreditCard,
  MessageCircle,
  FileCheck,
  Bell,
  ExternalLink,
  Share2,
  Radio,
  MessageSquareQuote,
  Trophy,
  Mail
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAdminTransactions } from '@/hooks/useAdminData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { preloadRoute } from '@/lib/routePreloader';

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  // Fetch pending counts for badges
  const { data: deposits } = useAdminTransactions('deposit');
  const { data: withdrawals } = useAdminTransactions('withdrawal');
  const { data: pendingTickets } = useQuery({
    queryKey: ['admin-pending-tickets'],
    queryFn: async () => {
      const { count } = await supabase
        .from('support_tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open');
      return count || 0;
    },
  });
  const { data: pendingKYC } = useQuery({
    queryKey: ['admin-pending-kyc-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('kyc_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');
      return count || 0;
    },
    refetchInterval: 30000,
  });

  const pendingDepositCount = deposits?.filter(d => d.status === 'pending').length || 0;
  const pendingWithdrawalCount = withdrawals?.filter(w => w.status === 'pending').length || 0;

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin', badge: 0 },
    { icon: Users, label: 'Users', path: '/admin/users', badge: 0 },
    { icon: FileCheck, label: 'KYC', path: '/admin/kyc', badge: pendingKYC || 0 },
    { icon: ArrowUpRight, label: 'Deposits', path: '/admin/deposits', badge: pendingDepositCount },
    { icon: ArrowDownLeft, label: 'Withdrawals', path: '/admin/withdrawals', badge: pendingWithdrawalCount },
    { icon: CreditCard, label: 'Payments', path: '/admin/payment-settings', badge: 0 },
    { icon: Share2, label: 'Referral', path: '/admin/referral', badge: 0 },
    { icon: TrendingUp, label: 'Markets', path: '/admin/markets', badge: 0 },
    { icon: Radio, label: 'OTC Settings', path: '/admin/otc', badge: 0 },
    { icon: BarChart3, label: 'Trades', path: '/admin/trades', badge: 0 },
    { icon: Trophy, label: 'Tournaments', path: '/admin/tournaments', badge: 0 },
    { icon: Bell, label: 'Notifications', path: '/admin/notifications', badge: 0 },
    { icon: Users, label: 'Copy Trading', path: '/admin/copy-trading', badge: 0 },
    { icon: Zap, label: 'Copy Signals', path: '/admin/copy-signals', badge: 0 },
    { icon: MessageSquareQuote, label: 'Testimonials', path: '/admin/testimonials', badge: 0 },
    { icon: MessageCircle, label: 'Support', path: '/admin/support', badge: pendingTickets || 0 },
    { icon: ToggleLeft, label: 'Features', path: '/admin/features', badge: 0 },
    { icon: Zap, label: 'Signals', path: '/admin/signals', badge: 0 },
    { icon: Crown, label: 'Leaderboard', path: '/admin/leaderboard', badge: 0 },
    { icon: Mail, label: 'Email Settings', path: '/admin/email-settings', badge: 0 },
    { icon: Settings, label: 'Settings', path: '/admin/settings', badge: 0 },
  ];

  const renderSidebarContent = (isMobile = false) => (
    <div className={`flex flex-col ${isMobile ? 'h-[calc(100vh-80px)]' : 'h-full'}`}>
      {/* Logo */}
      {!isMobile && (
        <div className="h-16 flex items-center justify-between px-4 border-b border-admin-border/30 bg-gradient-to-r from-transparent to-admin-primary/5">
          {!collapsed && (
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-admin-primary via-admin-accent to-admin-primary flex items-center justify-center shadow-lg admin-glow relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent" />
                <Shield className="w-5 h-5 text-white relative z-10" />
              </div>
              <div>
                <span className="font-bold text-lg admin-gradient-text block">Admin Panel</span>
                <span className="text-[10px] text-admin-muted-foreground uppercase tracking-wider">Control Center</span>
              </div>
            </div>
          )}
          {collapsed && (
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-admin-primary via-admin-accent to-admin-primary flex items-center justify-center shadow-lg mx-auto admin-glow relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent" />
              <Shield className="w-5 h-5 text-white relative z-10" />
            </div>
          )}
        </div>
      )}

      {/* Toggle Button */}
      {!isMobile && (
        <div className="px-3 py-3 border-b border-admin-border/30">
          <button
            onClick={onToggle}
            className="w-full p-2.5 rounded-xl bg-admin-sidebar-accent/50 hover:bg-admin-primary/20 text-admin-muted-foreground hover:text-admin-primary transition-all duration-300 flex items-center justify-center gap-2 group"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            ) : (
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            )}
            {!collapsed && <span className="text-sm font-medium">Collapse Menu</span>}
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className={`flex-1 p-2 space-y-1 overflow-y-auto ${isMobile ? 'mt-0' : 'mt-2'}`}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onPointerDown={() => preloadRoute(item.path)}
              onMouseEnter={() => preloadRoute(item.path)}
              onFocus={() => preloadRoute(item.path)}
              className={`admin-nav-item touch-target ${isActive ? 'active' : ''}`}
            >
              <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-admin-primary' : ''}`} />
              {(!collapsed || isMobile) && (
                <span className="text-sm font-medium">{item.label}</span>
              )}
              {/* Pending Badge */}
              {item.badge > 0 && (!collapsed || isMobile) && (
                <span className="ml-auto flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold bg-destructive text-destructive-foreground rounded-full animate-pulse">
                  {item.badge}
                </span>
              )}
              {/* Collapsed badge dot */}
              {item.badge > 0 && collapsed && !isMobile && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full animate-pulse" />
              )}
              {isActive && !collapsed && item.badge === 0 && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-admin-primary animate-pulse" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="flex-shrink-0 p-3 border-t border-admin-border/30 space-y-2 bg-gradient-to-t from-admin-sidebar to-transparent">
        {/* View Site - only show on desktop */}
        {!isMobile && (
          <Link to="/">
            <Button
              variant="ghost"
              className={`w-full justify-start gap-3 text-admin-muted-foreground hover:text-admin-primary hover:bg-admin-sidebar-accent/50 rounded-xl transition-all duration-300 ${
                collapsed ? 'px-3' : ''
              }`}
            >
              <ExternalLink className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span>View Site</span>}
            </Button>
          </Link>
        )}
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={`w-full justify-start gap-3 text-admin-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all duration-300 ${
            collapsed && !isMobile ? 'px-3' : ''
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
      <aside className={`hidden lg:block fixed left-0 top-0 h-full admin-sidebar transition-all duration-300 z-40 ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Trigger & Sheet */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 admin-header">
        <div className="flex items-center justify-between px-4 py-3">
          <Sheet>
            <SheetTrigger asChild>
              <button className="p-2.5 rounded-xl bg-admin-sidebar-accent hover:bg-admin-primary/20 transition-colors touch-target relative">
                <Menu className="w-5 h-5 text-admin-foreground" />
                {/* Total pending indicator */}
                {(pendingDepositCount + pendingWithdrawalCount + (pendingTickets || 0)) > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {pendingDepositCount + pendingWithdrawalCount + (pendingTickets || 0)}
                  </span>
                )}
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 admin-sidebar border-admin-border/30">
              <SheetHeader className="p-4 border-b border-admin-border/30 bg-gradient-to-r from-transparent to-admin-primary/5">
                <div className="flex items-center justify-between">
                  <SheetTitle className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-admin-primary via-admin-accent to-admin-primary flex items-center justify-center shadow-lg admin-glow relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent" />
                      <Shield className="w-5 h-5 text-white relative z-10" />
                    </div>
                    <span className="admin-gradient-text font-bold text-lg">Admin Panel</span>
                  </SheetTitle>
                  <SheetClose className="p-2 rounded-lg hover:bg-admin-sidebar-accent text-admin-muted transition-colors">
                    <X className="w-5 h-5" />
                  </SheetClose>
                </div>
              </SheetHeader>
              {renderSidebarContent(true)}
            </SheetContent>
          </Sheet>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-admin-primary to-admin-accent flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold admin-gradient-text">Admin</span>
          </div>
          
          {/* Header action buttons for mobile */}
          <div className="flex items-center gap-2">
            <Link to="/">
              <button className="p-2.5 rounded-xl bg-admin-sidebar-accent hover:bg-admin-primary/20 transition-colors touch-target">
                <ExternalLink className="w-5 h-5 text-admin-foreground" />
              </button>
            </Link>
            <button 
              onClick={handleLogout}
              className="p-2.5 rounded-xl bg-admin-sidebar-accent hover:bg-destructive/20 transition-colors touch-target"
            >
              <LogOut className="w-5 h-5 text-admin-foreground" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminSidebar;
