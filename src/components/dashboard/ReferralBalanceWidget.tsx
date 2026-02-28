import React from 'react';
import { Link } from 'react-router-dom';
import { Share2, Users, Wallet, LinkIcon } from 'lucide-react';
import { useReferral } from '@/hooks/useReferral';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const ReferralBalanceWidget: React.FC = () => {
  const { referralWallet, referredUsers, isLoading } = useReferral();

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm p-4 lg:p-6">
        <div className="flex items-center gap-3 mb-4">
          <Skeleton className="w-9 h-9 rounded-xl" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
        <Skeleton className="h-9 w-full rounded-xl mt-4" />
      </div>
    );
  }

  const balance = referralWallet?.balance || 0;
  const totalEarnings = (referralWallet?.total_deposit_commission || 0) + (referralWallet?.total_trade_commission || 0) + (referralWallet?.total_copy_trade_commission || 0);
  const referralCount = referredUsers?.length || 0;

  return (
    <div className="rounded-2xl border border-border/30 bg-card/50 backdrop-blur-sm p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3 lg:mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Share2 className="w-4 h-4 lg:w-5 lg:h-5 text-primary" />
          </div>
          <h3 className="text-sm lg:text-base font-semibold text-foreground">Referral Program</h3>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="p-2.5 rounded-xl bg-emerald-500/8 border border-emerald-500/15 text-center">
          <Wallet className="w-3.5 h-3.5 text-emerald-400 mx-auto mb-1" />
          <p className="text-sm lg:text-base font-bold text-emerald-400 font-mono">${balance.toFixed(2)}</p>
          <p className="text-[9px] text-muted-foreground mt-0.5">Available</p>
        </div>
        <div className="p-2.5 rounded-xl bg-primary/8 border border-primary/15 text-center">
          <Users className="w-3.5 h-3.5 text-primary mx-auto mb-1" />
          <p className="text-sm lg:text-base font-bold text-primary font-mono">{referralCount}</p>
          <p className="text-[9px] text-muted-foreground mt-0.5">Referrals</p>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-500/8 border border-amber-500/15 text-center">
          <LinkIcon className="w-3.5 h-3.5 text-amber-400 mx-auto mb-1" />
          <p className="text-sm lg:text-base font-bold text-amber-400 font-mono">${totalEarnings.toFixed(2)}</p>
          <p className="text-[9px] text-muted-foreground mt-0.5">Total Earned</p>
        </div>
      </div>

      <Link to="/referral" className="block">
        <Button className="w-full h-9 text-xs lg:text-sm rounded-xl bg-primary hover:bg-primary/90 transition-all active:scale-[0.98]" size="sm">
          <Share2 className="w-3.5 h-3.5 mr-1.5" />
          Share & Earn More
        </Button>
      </Link>
    </div>
  );
};

export default ReferralBalanceWidget;
