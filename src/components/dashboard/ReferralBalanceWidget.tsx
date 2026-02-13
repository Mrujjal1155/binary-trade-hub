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
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Share2 className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-base lg:text-lg font-semibold text-foreground">Referral Bonus</h3>
        </div>
        <Link to="/referral">
          <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
            View All
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        {/* Available Balance */}
        <div className="p-2.5 sm:p-3 rounded-xl bg-success/10 border border-success/20">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
            <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-success" />
            <span className="text-[10px] sm:text-xs text-muted-foreground">Available</span>
          </div>
          <p className="text-base sm:text-lg lg:text-xl font-bold text-success">
            ${balance.toFixed(2)}
          </p>
        </div>

        {/* Total Referrals */}
        <div className="p-2.5 sm:p-3 rounded-xl bg-primary/10 border border-primary/20">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
            <span className="text-[10px] sm:text-xs text-muted-foreground">Referrals</span>
          </div>
          <p className="text-base sm:text-lg lg:text-xl font-bold text-primary">
            {referralCount}
          </p>
        </div>
      </div>

      {/* Total Earnings */}
      <div className="mt-4 pt-4 border-t border-border/50">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total Earnings</span>
          <span className="text-sm font-semibold text-foreground">${totalEarnings.toFixed(2)}</span>
        </div>
      </div>

      {/* Quick Action */}
      <Link to="/referral" className="block mt-4">
        <Button className="w-full bg-gradient-to-r from-primary to-primary/80" size="sm">
          <Share2 className="w-4 h-4 mr-2" />
          Share & Earn More
        </Button>
      </Link>
    </div>
  );
};

export default ReferralBalanceWidget;
