import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, TrendingUp, BarChart2, Crown, Zap, Wallet, ArrowDownCircle, ArrowUpCircle, History, Settings, LogOut } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { preloadRoute } from '@/lib/routePreloader';

interface MoreMenuDrawerProps {
  open: boolean;
  onClose: () => void;
}

const MoreMenuDrawer: React.FC<MoreMenuDrawerProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { logout, profile } = useAuth();
  const isBlocked = profile?.is_blocked;

  const handleNavigate = (path: string) => {
    preloadRoute(path);
    navigate(path);
    onClose();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
    onClose();
  };

  const menuItems = [
    { icon: <TrendingUp className="w-5 h-5" />, label: 'Market', path: '/market' },
    { icon: <BarChart2 className="w-5 h-5" />, label: 'Analytics', path: '/analytics' },
    { icon: <Crown className="w-5 h-5" />, label: 'TOP', path: '/top', badge: 'PRO' },
    { icon: <Zap className="w-5 h-5" />, label: 'Signals', path: '/signals', badge: 'NEW' },
  ];

  const accountItems = [
    { icon: <ArrowDownCircle className="w-5 h-5 text-success" />, label: 'Deposit', path: '/wallet' },
    { icon: <ArrowUpCircle className="w-5 h-5 text-warning" />, label: 'Withdrawal', path: '/wallet' },
    { icon: <History className="w-5 h-5" />, label: 'Transactions', path: '/transactions' },
    { icon: <Wallet className="w-5 h-5" />, label: 'Trades', path: '/trades' },
  ];

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-3xl bg-card border-border/50 p-0">
        {/* Header */}
        <SheetHeader className="p-4 border-b border-border/50">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg font-bold text-foreground">Menu</SheetTitle>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </SheetHeader>

        {/* Content */}
        <div className="p-4 space-y-6 overflow-y-auto h-full pb-32">
          {/* Main Menu Items - hide for blocked users */}
          {!isBlocked && (
            <>
              <div className="space-y-1">
                {menuItems.map((item) => (
                  <button
                    key={item.label}
                    onPointerDown={() => preloadRoute(item.path)}
                    onClick={() => handleNavigate(item.path)}
                    className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-muted-foreground">{item.icon}</div>
                      <span className="font-medium text-foreground">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.badge === 'NEW' ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="h-px bg-border/50" />
            </>
          )}

          {/* Account Section */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 mb-2">
              Account
            </h3>
            <div className="space-y-1">
              {accountItems
                .filter(item => !isBlocked || item.label === 'Deposit' || item.label === 'Withdrawal')
                .map((item) => (
                <button
                  key={item.label}
                  onPointerDown={() => preloadRoute(item.path)}
                  onClick={() => handleNavigate(item.path)}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-secondary/50 transition-colors"
                >
                  <div>{item.icon}</div>
                  <span className="font-medium text-foreground">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-border/50" />

          {/* Settings & Logout */}
          <div className="flex items-center gap-3">
            {!isBlocked && (
              <button
                onClick={() => handleNavigate('/settings')}
                onPointerDown={() => preloadRoute('/settings')}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-secondary/50 hover:bg-secondary transition-colors"
              >
                <Settings className="w-5 h-5 text-muted-foreground" />
                <span className="font-medium text-foreground">Settings</span>
              </button>
            )}
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-destructive/10 hover:bg-destructive/20 transition-colors"
            >
              <LogOut className="w-5 h-5 text-destructive" />
              <span className="font-medium text-destructive">Logout</span>
            </button>
          </div>

          {/* Divider */}
          <div className="h-px bg-border/50" />

          {/* Social Section */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-center mb-4">
              Join Us
            </h3>
            <div className="flex items-center justify-center gap-4">
              <a href="#" className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a href="#" className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
              </a>
              <a href="#" className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 0 1 1.772 1.153 4.902 4.902 0 0 1 1.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 0 1-1.153 1.772 4.902 4.902 0 0 1-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 0 1-1.772-1.153 4.902 4.902 0 0 1-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 0 1 1.153-1.772A4.902 4.902 0 0 1 5.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 0 0-.748-1.15 3.098 3.098 0 0 0-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 1 1 0 10.27 5.135 5.135 0 0 1 0-10.27zm0 1.802a3.333 3.333 0 1 0 0 6.666 3.333 3.333 0 0 0 0-6.666zm5.338-3.205a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default MoreMenuDrawer;
