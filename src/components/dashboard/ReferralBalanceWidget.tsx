import React from 'react';
import { Link } from 'react-router-dom';
import { Share2, ArrowRight, Users, Wallet } from 'lucide-react';
import { useReferral } from '@/hooks/useReferral';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const ReferralBalanceWidget: React.FC = () => {
  const { referralWallet, referredUsers, isLoading } = useReferral();

  if (isLoading) {
    return (
      <div className="glass-card p-4 lg:p-6">
        <div className="flex items-center gap-3 mb-4">
          <Skeleton className="w-10 h-10 rounded-xl" />
          <Skeleton className="h-6 w-32" />
        </div>
        <Skeleton className="h-8 w-24 mb-2" />
        <Skeleton className="h-4 w-40" />
      </div>
    );
  }

  const balance = referralWallet?.balance || 0;
  const totalEarnings = (referralWallet?.total_deposit_commission || 0) + (referralWallet?.total_trade_commission || 0) + (referralWallet?.total_copy_trade_commission || 0);
  const referralCount = referredUsers?.length || 0;

  return (
    <div className="glass-card p-4 lg:p-6">
      <div className="flex items-center justify-between mb-3 lg:mb-4">
        <div className="flex items-center gap-2 lg:gap-3">
          <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Share2 className="w-4 h-4 lg:w-5 lg:h-5 text-primary" />
          </div>
          <h3 className="text-sm lg:text-lg font-semibold text-foreground">Referral Bonus</h3>
        </div>
        <Link to="/referral">
          <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 text-[11px] lg:text-sm h-7 lg:h-8 px-2 lg:px-3">
            View All
            <ArrowRight className="w-3 h-3 lg:w-4 lg:h-4 ml-1" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <div className="p-2.5 sm:p-3 rounded-xl bg-success/10 border border-success/20">
          <div className="flex items-center gap-1.5 mb-1">
            <Wallet className="w-3.5 h-3.5 text-success" />
            <span className="text-[10px] text-muted-foreground">Available</span>
          </div>
          <p className="text-sm sm:text-lg lg:text-xl font-bold text-success">
            ${balance.toFixed(2)}
          </p>
        </div>
        <div className="p-2.5 sm:p-3 rounded-xl bg-primary/10 border border-primary/20">
          <div className="flex items-center gap-1.5 mb-1">
            <Users className="w-3.5 h-3.5 text-primary" />
            <span className="text-[10px] text-muted-foreground">Referrals</span>
          </div>
          <p className="text-sm sm:text-lg lg:text-xl font-bold text-primary">
            {referralCount}
          </p>
        </div>
      </div>

      <div className="mt-3 lg:mt-4 pt-3 lg:pt-4 border-t border-border/50">
        <div className="flex items-center justify-between">
          <span className="text-xs lg:text-sm text-muted-foreground">Total Earnings</span>
          <span className="text-xs lg:text-sm font-semibold text-foreground">${totalEarnings.toFixed(2)}</span>
        </div>
      </div>

      <Link to="/referral" className="block mt-3 lg:mt-4">
        <Button className="w-full bg-gradient-to-r from-primary to-primary/80 h-8 lg:h-9 text-xs lg:text-sm" size="sm">
          <Share2 className="w-3.5 h-3.5 lg:w-4 lg:h-4 mr-1.5" />
          Share & Earn More
        </Button>
      </Link>
    </div>
  );
};

export default ReferralBalanceWidget;
