import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, ArrowDownToLine, ArrowUpFromLine, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import NotificationPanel from '@/components/notifications/NotificationPanel';

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ onMenuClick }) => {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-3 lg:px-5 sticky top-0 z-30">
      {/* Left — greeting */}
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden h-9 w-9"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </Button>

        <div className="hidden sm:flex flex-col min-w-0">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider leading-none">
            {greeting}
          </span>
          <span className="text-[14px] font-semibold text-foreground truncate leading-tight mt-1">
            {displayName}
          </span>
        </div>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-2">
        <BalanceSwitcher />

        <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-border ml-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/wallet?tab=deposit')}
            className="h-8 px-3 gap-1.5 border-border hover:border-success/40 hover:bg-success/5 hover:text-success"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span className="text-xs font-semibold">Deposit</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/wallet?tab=withdraw')}
            className="h-8 px-3 gap-1.5 border-border hover:border-primary/40 hover:bg-primary/5"
          >
            <ArrowUpFromLine className="w-3.5 h-3.5" />
            <span className="text-xs font-semibold">Withdraw</span>
          </Button>
        </div>

        <Button
          size="sm"
          onClick={() => navigate('/trading')}
          className="h-8 px-3 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20 font-semibold"
        >
          <Zap className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span className="text-xs">Trade</span>
        </Button>

        <NotificationPanel />

        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border ml-1">
          <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center ring-1 ring-border overflow-hidden">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-primary">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
