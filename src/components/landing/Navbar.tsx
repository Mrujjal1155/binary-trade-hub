import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { TrendingUp, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import NotificationPanel from '@/components/notifications/NotificationPanel';
import { useBranding } from '@/hooks/useBranding';

const Navbar: React.FC = React.memo(() => {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const { branding } = useBranding();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14 lg:h-16">
          <Link to="/" className="flex items-center gap-2">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.siteName} className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl object-contain" loading="eager" fetchPriority="high" />
            ) : (
              <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 lg:w-6 lg:h-6 text-primary" />
              </div>
            )}
            <span className="text-lg lg:text-xl font-bold text-foreground">{branding.siteName}</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Home</Link>
            <Link to="/market" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Markets</Link>
            <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About</Link>
            <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Blog</Link>
            <Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <NotificationPanel />
                <Button variant="hero" asChild>
                  <Link to="/dashboard">Dashboard</Link>
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Login</Link>
                </Button>
                <Button variant="hero" asChild>
                  <Link to="/signup">Start Trading</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            {user && <NotificationPanel />}
            <button 
              className="text-foreground p-2 touch-target"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-background border-b border-border">
          <div className="container mx-auto px-4 py-4 flex flex-col gap-2">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors py-3 touch-target" onClick={() => setIsOpen(false)}>Home</Link>
            <Link to="/market" className="text-muted-foreground hover:text-foreground transition-colors py-3 touch-target" onClick={() => setIsOpen(false)}>Markets</Link>
            <Link to="/about" className="text-muted-foreground hover:text-foreground transition-colors py-3 touch-target" onClick={() => setIsOpen(false)}>About</Link>
            <Link to="/blog" className="text-muted-foreground hover:text-foreground transition-colors py-3 touch-target" onClick={() => setIsOpen(false)}>Blog</Link>
            <Link to="/contact" className="text-muted-foreground hover:text-foreground transition-colors py-3 touch-target" onClick={() => setIsOpen(false)}>Contact</Link>
            <div className="flex flex-col gap-2 pt-4 border-t border-border">
              {user ? (
                <Button variant="hero" asChild className="w-full h-12">
                  <Link to="/dashboard" onClick={() => setIsOpen(false)}>Dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button variant="outline" asChild className="w-full h-12">
                    <Link to="/login" onClick={() => setIsOpen(false)}>Login</Link>
                  </Button>
                  <Button variant="hero" asChild className="w-full h-12">
                    <Link to="/signup" onClick={() => setIsOpen(false)}>Start Trading</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
});

Navbar.displayName = 'Navbar';

export default Navbar;
