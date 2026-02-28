import React from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Separator } from '@/components/ui/separator';

// Routes blocked users ARE allowed to visit
const ALLOWED_ROUTES = ['/wallet', '/support', '/support-tickets', '/terms'];

const BlockedAccountGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading || !isAuthenticated || !profile) return <>{children}</>;

  const isBlocked = profile.is_blocked;
  if (!isBlocked) return <>{children}</>;

  // Check if current route is allowed (exact match for / or startsWith for others)
  const isPublicRoute = ['/', '/login', '/signup', '/about', '/contact', '/blog', '/privacy'].some(
    r => location.pathname === r || (r !== '/' && location.pathname.startsWith(r))
  );
  const isAllowedRoute = isPublicRoute || ALLOWED_ROUTES.some(r => location.pathname.startsWith(r));

  // If on a restricted route, redirect to wallet
  if (!isAllowedRoute) {
    return <Navigate to="/wallet" replace />;
  }

  // Show the blocked dialog overlay on allowed pages
  return (
    <>
      {children}
      <BlockedDialog />
    </>
  );
};

const BlockedDialog: React.FC = () => {
  const [open, setOpen] = React.useState(true);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-warning" />
            </div>
            <DialogTitle className="text-xl">Account is blocked</DialogTitle>
          </div>
          <Separator className="my-3" />
          <DialogDescription className="text-sm text-muted-foreground pt-2">
            Access to your account was blocked due to violation of the{' '}
            <Link to="/terms" className="text-primary hover:underline">Platform rules</Link>.
            {' '}You can still request a withdrawal.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 pt-3">
          <Button asChild className="w-full">
            <Link to="/wallet" onClick={() => setOpen(false)}>
              Go to Withdrawal
            </Link>
          </Button>
          <Button variant="link" asChild className="text-primary">
            <Link to="/support" onClick={() => setOpen(false)}>
              Contact support
            </Link>
          </Button>
          <Separator />
          <Button variant="destructive" className="w-full" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BlockedAccountGuard;
