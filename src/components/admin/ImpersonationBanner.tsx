import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ShieldAlert, LogOut } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ImpersonationBanner: React.FC = () => {
  const { profile, isAdmin } = useAuth();

  // Check if we're in impersonation mode (stored in sessionStorage)
  const impersonationData = sessionStorage.getItem('admin_impersonation');

  if (!impersonationData) return null;

  const { adminEmail } = JSON.parse(impersonationData);

  const handleBackToAdmin = async () => {
    // Sign out from impersonated user
    await supabase.auth.signOut();
    sessionStorage.removeItem('admin_impersonation');
    toast.success('Returning to admin panel...');
    // Redirect to admin login
    window.location.href = '/admin/login';
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] bg-destructive/95 backdrop-blur-sm text-destructive-foreground px-4 py-2 flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-2 min-w-0">
        <ShieldAlert className="w-4 h-4 flex-shrink-0" />
        <span className="text-sm font-medium truncate">
          Viewing as <strong>{profile?.full_name || profile?.email || 'User'}</strong>
        </span>
        <span className="text-xs opacity-75 hidden sm:inline">
          (Admin: {adminEmail})
        </span>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={handleBackToAdmin}
        className="bg-white/10 border-white/20 text-white hover:bg-white/20 gap-1.5 flex-shrink-0"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Back to Admin</span>
        <span className="sm:hidden">Admin</span>
      </Button>
    </div>
  );
};

export default ImpersonationBanner;
