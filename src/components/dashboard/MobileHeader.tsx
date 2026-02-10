import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, TrendingUp, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import BalanceSwitcher from '@/components/BalanceSwitcher';

interface MobileHeaderProps {
  sidebarContent: React.ReactNode;
}

const MobileHeader: React.FC<MobileHeaderProps> = ({ sidebarContent }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Hide on trading page - it has its own TradingTopBar
  if (location.pathname === '/trading') return null;

  return (
    <header className="lg:hidden fixed top-0 left-0 right-0 z-[9999] bg-card/90 backdrop-blur-xl border-b border-border/30">
      <div className="flex items-center justify-between px-4 py-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <button className="p-2 rounded-xl bg-muted/50 touch-target hover:bg-muted/80 transition-colors">
              <Menu className="w-5 h-5 text-foreground" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 bg-card/95 backdrop-blur-xl border-r border-border/30">
            <div className="flex items-center justify-between px-4 h-16 border-b border-border/30">
              <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                  <TrendingUp className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-foreground text-lg tracking-tight">Bitoria</span>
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

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-foreground">Bitoria</span>
        </div>

        <BalanceSwitcher compact />
      </div>
    </header>
  );
};

export default React.memo(MobileHeader);
