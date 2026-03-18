import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ShieldCheck, ArrowRight, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';

const KYCPopup: React.FC = () => {
  const { profile } = useAuth();
  const { data: featureToggles } = useFeatureToggles();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (featureToggles?.kyc_enabled === false) return;
    if (profile && (!profile.kyc_status || profile.kyc_status === 'none' || profile.kyc_status === 'rejected')) {
      const timer = setTimeout(() => setOpen(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [profile, featureToggles]);

  if (!profile || (profile.kyc_status && profile.kyc_status !== 'none' && profile.kyc_status !== 'rejected') || featureToggles?.kyc_enabled === false) {
    return null;
  }

  const isRejected = profile.kyc_status === 'rejected';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-center text-xl">
            {isRejected ? 'KYC Verification Rejected' : 'Verify Your Identity'}
          </DialogTitle>
          <DialogDescription className="text-center">
            {isRejected 
              ? 'Your KYC was rejected. Please resubmit with correct documents to access all features.'
              : 'Complete KYC verification to unlock full trading features, deposits, and withdrawals.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          <div className="text-sm text-muted-foreground space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span>Unlock real balance trading</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span>Enable deposits & withdrawals</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span>Access all platform features</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <Button asChild className="w-full">
              <Link to="/kyc" onClick={() => setOpen(false)}>
                {isRejected ? 'Resubmit KYC' : 'Verify Now'} <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={() => setOpen(false)}>
              Maybe Later
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default KYCPopup;
