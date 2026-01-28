import React from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  ArrowUpRight,
  ArrowDownLeft,
  ToggleLeft,
  Zap,
  Crown,
  CreditCard,
  MessageCircle,
  FileCheck,
  Bell
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/admin' },
  { icon: Users, label: 'Users', path: '/admin/users' },
  { icon: FileCheck, label: 'KYC', path: '/admin/kyc' },
  { icon: ArrowUpRight, label: 'Deposits', path: '/admin/deposits' },
  { icon: ArrowDownLeft, label: 'Withdrawals', path: '/admin/withdrawals' },
  { icon: CreditCard, label: 'Payments', path: '/admin/payments' },
  { icon: TrendingUp, label: 'Markets', path: '/admin/markets' },
  { icon: BarChart3, label: 'Trades', path: '/admin/trades' },
  { icon: Bell, label: 'Notifications', path: '/admin/notifications' },
  { icon: MessageCircle, label: 'Support', path: '/admin/support' },
  { icon: ToggleLeft, label: 'Features', path: '/admin/features' },
  { icon: Zap, label: 'Signals', path: '/admin/signals' },
  { icon: Crown, label: 'Leaderboard', path: '/admin/leaderboard' },
  { icon: Settings, label: 'Settings', path: '/admin/settings' },
];

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed, onToggle }) => {
  const location = useLocation();
  const { logout } = useAuth();

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      {!isMobile && (
        <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <span className="font-bold text-sidebar-foreground block">Admin</span>
                <span className="text-xs text-muted-foreground">Control Panel</span>
              </div>
            </div>
          )}
          <button
            onClick={onToggle}
            className="p-2 rounded-lg hover:bg-sidebar-accent text-sidebar-foreground transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className={`flex-1 p-2 space-y-1 ${isMobile ? 'mt-0' : 'mt-4'}`}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 touch-target ${
                isActive 
                  ? 'bg-sidebar-accent text-sidebar-primary' 
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {(!collapsed || isMobile) && <span className="text-sm font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-2 border-t border-sidebar-border">
        <Link to="/">
          <Button
            variant="ghost"
            className={`w-full justify-start gap-3 text-muted-foreground hover:text-foreground mb-2 ${
              collapsed && !isMobile ? 'px-3' : ''
            }`}
          >
            <TrendingUp className="w-5 h-5 flex-shrink-0" />
            {(!collapsed || isMobile) && <span>View Site</span>}
          </Button>
        </Link>
        <Button
          variant="ghost"
          onClick={logout}
          className={`w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 ${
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
      <aside className={`hidden lg:block fixed left-0 top-0 h-full bg-sidebar border-r border-sidebar-border transition-all duration-300 z-40 ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Trigger & Sheet */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <Sheet>
            <SheetTrigger asChild>
              <button className="p-2 rounded-lg bg-secondary/50 touch-target">
                <Menu className="w-5 h-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="p-4 border-b border-border">
                <SheetTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" />
                  Admin Panel
                </SheetTitle>
              </SheetHeader>
              <SidebarContent isMobile />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground">Admin</span>
          </div>
          <div className="w-10" /> {/* Spacer for centering */}
        </div>
      </div>
    </>
  );
};

export default AdminSidebar;
