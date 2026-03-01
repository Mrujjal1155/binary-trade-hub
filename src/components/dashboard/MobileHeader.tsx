import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, TrendingUp, X, ArrowLeft } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import BalanceSwitcher from '@/components/BalanceSwitcher';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { useBranding } from '@/hooks/useBranding';

interface MobileHeaderProps {
  sidebarContent: React.ReactNode;
}

const SUB_PAGE_TITLES: Record<string, string> = {
  '/market': 'Markets',
  '/history': 'Trade History',
  '/trades': 'Trade History',
  '/transactions': 'Transactions',
  '/copy-trading': 'Copy Trading',
  '/referral': 'Referral',
  '/analytics': 'Analytics',
  '/signals': 'Signals',
  '/top': 'Top Traders',
  '/leaderboard': 'Leaderboard',
  '/kyc-submission': 'KYC Verification',
  '/kyc': 'KYC Verification',
  '/security': 'Security',
  '/support': 'Support',
  '/support-tickets': 'Support',
};

const MobileHeader: React.FC<MobileHeaderProps> = ({ sidebarContent }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { branding } = useBranding();

  // Hide on trading page - it has its own TradingTopBar
  if (location.pathname === '/trading') return null;

  const subPageTitle = SUB_PAGE_TITLES[location.pathname];
  const isSubPage = !!subPageTitle;

  const handleBack = () => {
    navigate('/dashboard');
  };

  return (
    <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-card/90 backdrop-blur-xl border-b border-border/30">
      <div className="flex items-center justify-between px-4 py-3">
        {isSubPage ? (
          <button onClick={handleBack} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50 active:scale-95 transition-transform min-w-[44px] min-h-[44px] flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        ) : (
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button className="p-2 rounded-xl bg-muted/50 touch-target hover:bg-muted/80 transition-colors">
                <Menu className="w-5 h-5 text-foreground" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-card/95 backdrop-blur-xl border-r border-border/30">
              <div className="flex items-center justify-between px-4 h-16 border-b border-border/30">
                <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
                  {branding.logoUrl ? (
                    <img src={branding.logoUrl} alt={branding.siteName} className="w-9 h-9 rounded-xl object-contain" />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                      <TrendingUp className="w-5 h-5 text-primary-foreground" />
                    </div>
                  )}
                  <span className="font-bold text-foreground text-lg tracking-tight">{branding.siteName}</span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg hover:bg-muted/50 text-muted-foreground transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {sidebarContent}
            </SheetContent>
          </Sheet>
        )}

        <div className="flex items-center gap-2.5">
          {isSubPage ? (
            <h1 className="text-lg font-bold text-foreground">{subPageTitle}</h1>
          ) : (
            <Link to="/" className="flex items-center gap-2.5 no-underline">
              {branding.logoUrl ? (
                <img src={branding.logoUrl} alt={branding.siteName} className="w-8 h-8 rounded-xl object-contain shadow-sm" />
              ) : (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/25">
                  <TrendingUp className="w-4 h-4 text-primary-foreground" />
                </div>
              )}
              <span className="font-bold text-foreground text-base tracking-tight">{branding.siteName?.split(' ')[0] || 'Bitoria'}</span>
            </Link>
          )}
        </div>

        {!isSubPage && (
          <div className="flex items-center gap-1.5">
            <BalanceSwitcher compact />
          </div>
        )}
      </div>
    </header>
  );
};

export default React.memo(MobileHeader);
