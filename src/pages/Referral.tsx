import React, { useState } from 'react';
import PageSEO from '@/components/PageSEO';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useReferral } from '@/hooks/useReferral';
import AppSidebar from '@/components/dashboard/AppSidebar';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  DollarSign, 
  Copy, 
  Check, 
  ArrowRight, 
  TrendingUp,
  Wallet,
  Gift,
  Share2,
  BarChart3,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const formatSmartAmount = (amount: number): string => {
  if (amount === 0) return '0.00';
  if (Math.abs(amount) >= 0.01) return amount.toFixed(2);
  if (Math.abs(amount) >= 0.001) return amount.toFixed(4);
  return amount.toFixed(6);
};

const Referral: React.FC = () => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { 
    referralCode, 
    referralWallet, 
    commissions, 
    referredUsers, 
    settings,
    isLoading, 
    transferToWallet,
    getReferralLink 
  } = useReferral();

  const [copied, setCopied] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [showAllCommissions, setShowAllCommissions] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  React.useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [authLoading, isAuthenticated, navigate]);

  const handleCopy = async () => {
    const link = getReferralLink();
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Referral link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTransfer = async () => {
    const amount = parseFloat(transferAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    if (amount > (referralWallet?.balance || 0)) {
      toast.error('Insufficient referral balance');
      return;
    }
    const success = await transferToWallet(amount);
    if (success) {
      setTransferAmount('');
    }
  };

  const depositSettings = settings.find(s => s.commission_type === 'deposit');
  const tradeSettings = settings.find(s => s.commission_type === 'trade');
  const copyTradeSettings = settings.find(s => s.commission_type === 'copy_trade');

  const displayedCommissions = showAllCommissions ? commissions : commissions.slice(0, 5);

  if (authLoading || isLoading) {
    return (
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <div className={`flex-1 flex items-center justify-center pt-16 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Referral Program" description="Invite friends and earn commissions on their trades and deposits." path="/referral" noIndex />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />




      {/* Mobile Layout */}
      <div className="lg:hidden pb-20 pt-16">
        <div className="p-4 space-y-4">
          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Share2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Earn commission by inviting friends</p>
            </div>
          </div>

          {/* Referral Link Card */}
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-primary" />
                Your Referral Link
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={getReferralLink()}
                  readOnly
                  className="bg-secondary/50 font-mono text-sm"
                />
                <Button 
                  onClick={handleCopy}
                  variant={copied ? "default" : "outline"}
                  className="min-w-[100px]"
                >
                  {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Share this link with friends. When they sign up and trade, you earn commission!
              </p>
            </CardContent>
          </Card>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{referredUsers.length}</p>
                    <p className="text-xs text-muted-foreground">Referred Users</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.balance || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Available Balance</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.total_deposit_commission || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Deposit Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-accent-foreground" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.total_trade_commission || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Trade Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-2">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Copy className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.total_copy_trade_commission || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Copy Trade Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Transfer & Commission Rates */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Transfer to Wallet */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRight className="w-5 h-5" />
                  Transfer to Main Wallet
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Transfer your referral earnings to your main trading wallet.
                </p>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Enter amount"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    className="flex-1"
                  />
                  <Button onClick={handleTransfer} disabled={!transferAmount}>
                    Transfer
                  </Button>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setTransferAmount((referralWallet?.balance || 0).toString())}
                >
                  Transfer All (${(referralWallet?.balance || 0).toFixed(2)})
                </Button>
              </CardContent>
            </Card>

            {/* Commission Rates */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Commission Rates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {depositSettings?.is_enabled && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Deposit Commission</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {depositSettings.levels.map((level) => (
                        <Badge key={level.level} variant="outline" className="text-xs">
                          Level {level.level}: {level.percentage}%
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                      <Gift className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        <span className="font-semibold text-amber-500">First deposit only</span> — You earn commission on your referral's very first deposit. Subsequent deposits do not generate additional commission.
                      </p>
                    </div>
                  </div>
                )}

                {tradeSettings?.is_enabled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Trade Commission (on profit)</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {tradeSettings.levels.map((level) => (
                        <Badge key={level.level} variant="outline" className="text-xs">
                          Level {level.level}: {level.percentage}%
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {copyTradeSettings?.is_enabled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Copy Trade Commission (on profit)</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {copyTradeSettings.levels.map((level) => (
                        <Badge key={level.level} variant="outline" className="text-xs">
                          Level {level.level}: {level.percentage}%
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {!depositSettings?.is_enabled && !tradeSettings?.is_enabled && !copyTradeSettings?.is_enabled && (
                  <p className="text-sm text-muted-foreground text-center py-2">No active commissions</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Commission History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Commission History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {commissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Gift className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No commissions yet</p>
                  <p className="text-sm">Share your referral link to start earning!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedCommissions.map((commission) => (
                    <div 
                      key={commission.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          commission.commission_type === 'deposit' 
                            ? 'bg-warning/20 text-warning' 
                            : commission.commission_type === 'copy_trade'
                              ? 'bg-emerald-500/20 text-emerald-500'
                              : 'bg-accent/20 text-accent-foreground'
                        }`}>
                          {commission.commission_type === 'deposit' 
                            ? <Wallet className="w-4 h-4" /> 
                            : commission.commission_type === 'copy_trade'
                              ? <Copy className="w-4 h-4" />
                              : <TrendingUp className="w-4 h-4" />
                          }
                        </div>
                        <div>
                          <p className="font-medium text-sm">
                            {commission.commission_type === 'deposit' ? 'Deposit' : commission.commission_type === 'copy_trade' ? 'Copy Trade' : 'Trade'} Commission
                          </p>
                          <p className="text-xs text-muted-foreground">
                            From: {commission.from_user_name || commission.from_user_email || `User #${commission.from_user_id.slice(0, 8)}...`}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Level {commission.level} • {commission.commission_percentage}% of ${formatSmartAmount(Number(commission.reference_amount))}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-success">+${formatSmartAmount(Number(commission.commission_amount))}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(commission.created_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                  ))}

                  {commissions.length > 5 && (
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => setShowAllCommissions(!showAllCommissions)}
                    >
                      {showAllCommissions ? (
                        <>
                          <ChevronUp className="w-4 h-4 mr-1" />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4 mr-1" />
                          Show All ({commissions.length})
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Referred Users */}
          {referredUsers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Referred Users ({referredUsers.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {referredUsers.slice(0, 10).map((user, index) => (
                    <div 
                      key={user.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium text-sm">User #{user.referred_id.slice(0, 8)}...</p>
                          <p className="text-xs text-muted-foreground">
                            Joined {format(new Date(user.created_at), 'MMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <div className="p-6 space-y-6 max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <Share2 className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Referral Program</h1>
              <p className="text-muted-foreground text-sm">Earn commission by inviting friends</p>
            </div>
          </div>

          {/* Referral Link Card */}
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-primary" />
                Your Referral Link
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={getReferralLink()}
                  readOnly
                  className="bg-secondary/50 font-mono text-sm"
                />
                <Button 
                  onClick={handleCopy}
                  variant={copied ? "default" : "outline"}
                  className="min-w-[100px]"
                >
                  {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Share this link with friends. When they sign up and trade, you earn commission!
              </p>
            </CardContent>
          </Card>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{referredUsers.length}</p>
                    <p className="text-xs text-muted-foreground">Referred Users</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.balance || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Available Balance</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.total_deposit_commission || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Deposit Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-accent-foreground" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.total_trade_commission || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Trade Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Copy className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${(referralWallet?.total_copy_trade_commission || 0).toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Copy Trade Commission</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Transfer & Commission Rates */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRight className="w-5 h-5" />
                  Transfer to Main Wallet
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Transfer your referral earnings to your main trading wallet.
                </p>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Enter amount"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    className="flex-1"
                  />
                  <Button onClick={handleTransfer} disabled={!transferAmount}>
                    Transfer
                  </Button>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setTransferAmount((referralWallet?.balance || 0).toString())}
                >
                  Transfer All (${(referralWallet?.balance || 0).toFixed(2)})
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Commission Rates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {depositSettings?.is_enabled && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Deposit Commission</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {depositSettings.levels.map((level) => (
                        <Badge key={level.level} variant="outline" className="text-xs">
                          Level {level.level}: {level.percentage}%
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                      <Gift className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        <span className="font-semibold text-amber-500">First deposit only</span> — You earn commission on your referral's very first deposit. Subsequent deposits do not generate additional commission.
                      </p>
                    </div>
                  </div>
                )}

                {tradeSettings?.is_enabled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Trade Commission (on profit)</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {tradeSettings.levels.map((level) => (
                        <Badge key={level.level} variant="outline" className="text-xs">
                          Level {level.level}: {level.percentage}%
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {copyTradeSettings?.is_enabled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">Copy Trade Commission (on profit)</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {copyTradeSettings.levels.map((level) => (
                        <Badge key={level.level} variant="outline" className="text-xs">
                          Level {level.level}: {level.percentage}%
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {!depositSettings?.is_enabled && !tradeSettings?.is_enabled && !copyTradeSettings?.is_enabled && (
                  <p className="text-sm text-muted-foreground text-center py-2">No active commissions</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Commission History - Desktop */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Commission History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {commissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Gift className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No commissions yet</p>
                  <p className="text-sm">Share your referral link to start earning!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedCommissions.map((commission) => (
                    <div 
                      key={commission.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          commission.commission_type === 'deposit' 
                            ? 'bg-warning/20 text-warning' 
                            : commission.commission_type === 'copy_trade'
                              ? 'bg-emerald-500/20 text-emerald-500'
                              : 'bg-accent/20 text-accent-foreground'
                        }`}>
                          {commission.commission_type === 'deposit' 
                            ? <Wallet className="w-4 h-4" /> 
                            : commission.commission_type === 'copy_trade'
                              ? <Copy className="w-4 h-4" />
                              : <TrendingUp className="w-4 h-4" />
                          }
                        </div>
                        <div>
                          <p className="font-medium text-sm">
                            {commission.commission_type === 'deposit' ? 'Deposit' : commission.commission_type === 'copy_trade' ? 'Copy Trade' : 'Trade'} Commission
                          </p>
                          <p className="text-xs text-muted-foreground">
                            From: {commission.from_user_name || commission.from_user_email || `User #${commission.from_user_id.slice(0, 8)}...`}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Level {commission.level} • {commission.commission_percentage}% of ${formatSmartAmount(Number(commission.reference_amount))}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-success">+${formatSmartAmount(Number(commission.commission_amount))}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(commission.created_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                  ))}

                  {commissions.length > 5 && (
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => setShowAllCommissions(!showAllCommissions)}
                    >
                      {showAllCommissions ? (
                        <>
                          <ChevronUp className="w-4 h-4 mr-1" />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4 mr-1" />
                          Show All ({commissions.length})
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Referred Users - Desktop */}
          {referredUsers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Referred Users ({referredUsers.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {referredUsers.slice(0, 10).map((user, index) => (
                    <div 
                      key={user.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium text-sm">User #{user.referred_id.slice(0, 8)}...</p>
                          <p className="text-xs text-muted-foreground">
                            Joined {format(new Date(user.created_at), 'MMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Referral;
