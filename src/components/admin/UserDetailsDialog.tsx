import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  User, Mail, Calendar, Shield, Wallet, 
  DollarSign, TrendingUp, Save, Loader2,
  UserCheck, UserX, Ban, AlertTriangle
} from 'lucide-react';
import { AdminUser, useUpdateUserBalance, useToggleUserBlock } from '@/hooks/useAdminData';
import { toast } from 'sonner';

interface UserDetailsDialogProps {
  user: AdminUser | null;
  onClose: () => void;
}

const UserDetailsDialog: React.FC<UserDetailsDialogProps> = ({ user, onClose }) => {
  const [demoBalance, setDemoBalance] = useState(user?.wallet?.demo_balance?.toString() || '0');
  const [realBalance, setRealBalance] = useState(user?.wallet?.real_balance?.toString() || '0');
  
  const updateBalance = useUpdateUserBalance();
  const toggleBlock = useToggleUserBlock();

  React.useEffect(() => {
    if (user) {
      setDemoBalance(user.wallet?.demo_balance?.toString() || '0');
      setRealBalance(user.wallet?.real_balance?.toString() || '0');
    }
  }, [user]);

  if (!user) return null;

  const handleSaveBalance = async () => {
    await updateBalance.mutateAsync({
      userId: user.id,
      demoBalance: parseFloat(demoBalance),
      realBalance: parseFloat(realBalance),
    });
  };

  const handleToggleBlock = async () => {
    await toggleBlock.mutateAsync({
      userId: user.id,
      isBlocked: !user.is_blocked,
    });
    onClose();
  };

  const getKycBadge = (status: string | null) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-success/10 text-success border-success/20">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-warning/10 text-warning border-warning/20">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Rejected</Badge>;
      default:
        return <Badge variant="secondary">None</Badge>;
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-lg font-bold text-primary">
                {user.full_name?.charAt(0) || user.email?.charAt(0) || '?'}
              </span>
            </div>
            <div>
              <p className="font-bold">{user.full_name || 'Unknown User'}</p>
              <p className="text-sm text-muted-foreground font-normal">{user.email}</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="details" className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="balance">Balance</TabsTrigger>
            <TabsTrigger value="actions">Actions</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">User ID</span>
                </div>
                <p className="font-mono text-xs">{user.id}</p>
              </div>

              <div className="p-4 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Email</span>
                </div>
                <p className="font-medium">{user.email || 'N/A'}</p>
              </div>

              <div className="p-4 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Joined</span>
                </div>
                <p className="font-medium">
                  {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">KYC Status</span>
                </div>
                {getKycBadge(user.kyc_status)}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-2">
                <Wallet className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Account Status</span>
              </div>
              <div className="flex items-center gap-2">
                {user.is_blocked ? (
                  <Badge variant="destructive" className="gap-1">
                    <Ban className="w-3 h-3" />
                    Blocked
                  </Badge>
                ) : (
                  <Badge className="bg-success/10 text-success border-success/20 gap-1">
                    <UserCheck className="w-3 h-3" />
                    Active
                  </Badge>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="balance" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span className="text-sm text-muted-foreground">Demo Balance</span>
                </div>
                <p className="text-2xl font-bold text-primary">
                  ${(user.wallet?.demo_balance || 0).toLocaleString()}
                </p>
              </div>

              <div className="p-4 rounded-lg bg-success/5 border border-success/20">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-4 h-4 text-success" />
                  <span className="text-sm text-muted-foreground">Real Balance</span>
                </div>
                <p className="text-2xl font-bold text-success">
                  ${(user.wallet?.real_balance || 0).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-secondary/50 space-y-4">
              <h4 className="font-medium">Adjust Balances</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Demo Balance ($)</Label>
                  <Input
                    type="number"
                    value={demoBalance}
                    onChange={(e) => setDemoBalance(e.target.value)}
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Real Balance ($)</Label>
                  <Input
                    type="number"
                    value={realBalance}
                    onChange={(e) => setRealBalance(e.target.value)}
                    className="bg-background"
                  />
                </div>
              </div>

              <Button 
                onClick={handleSaveBalance}
                disabled={updateBalance.isPending}
                className="w-full gap-2"
              >
                {updateBalance.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Balance Changes
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="actions" className="space-y-4 mt-4">
            <div className="p-4 rounded-lg bg-secondary/50">
              <h4 className="font-medium mb-4">Account Actions</h4>
              
              <div className="space-y-3">
                <Button
                  variant={user.is_blocked ? 'default' : 'destructive'}
                  onClick={handleToggleBlock}
                  disabled={toggleBlock.isPending}
                  className="w-full gap-2"
                >
                  {toggleBlock.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : user.is_blocked ? (
                    <UserCheck className="w-4 h-4" />
                  ) : (
                    <UserX className="w-4 h-4" />
                  )}
                  {user.is_blocked ? 'Unblock User' : 'Block User'}
                </Button>
              </div>
            </div>

            {user.is_blocked && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-muted-foreground">
                  <AlertTriangle className="w-4 h-4 inline mr-1" /> This user is currently blocked and cannot access their account or trade.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default UserDetailsDialog;
