import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  TrendingUp, 
  History, 
  User, 
  Wallet
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTrading } from '@/contexts/TradingContext';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: 'Home', path: '/dashboard' },
  { icon: TrendingUp, label: 'Trade', path: '/trading' },
  { icon: Wallet, label: 'Wallet', path: '/wallet' },
  { icon: History, label: 'History', path: '/history' },
  { icon: User, label: 'Profile', path: '/profile' },
];

const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const { wallet } = useAuth();
  const { isDemo } = useTrading();
  
  const balance = isDemo ? wallet?.demo_balance || 0 : wallet?.real_balance || 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden">
      {/* Balance Bar */}
      <div className="bg-card/95 backdrop-blur-xl border-t border-border/50 px-4 py-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isDemo ? 'bg-primary' : 'bg-success'}`} />
            <span className="text-xs font-medium text-muted-foreground">
              {isDemo ? 'Demo Account' : 'Real Account'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold font-mono text-foreground">
              ${balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="bg-card border-t border-border/50 pb-safe">
        <div className="flex items-center justify-around px-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-1 py-2.5 px-3 transition-all duration-200 touch-target ${
                  isActive 
                    ? 'text-primary' 
                    : 'text-muted-foreground active:text-foreground'
                }`}
              >
                <div className={`relative p-1.5 rounded-xl transition-all duration-200 ${
                  isActive ? 'bg-primary/10' : ''
                }`}>
                  <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : ''}`} />
                </div>
                <span className={`text-[10px] font-medium ${isActive ? 'text-primary' : ''}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default MobileBottomNav;
