import React, { useState, useEffect } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import { Shield, Lock, Eye, EyeOff, ShieldCheck, ShieldOff, Smartphone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { QRCodeSVG } from 'qrcode.react';

const Security: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // 2FA states
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [is2FALoading, setIs2FALoading] = useState(false);
  const [totpUri, setTotpUri] = useState('');
  const [factorId, setFactorId] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [showEnrollStep, setShowEnrollStep] = useState(false);
  const [challengeId, setChallengeId] = useState('');

  useEffect(() => {
    const check2FAStatus = async () => {
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (error) throw error;
        const verified = data?.totp?.find(f => f.status === 'verified');
        if (verified) {
          setIs2FAEnabled(true);
          setFactorId(verified.id);
        }
      } catch (err) {
        console.error('Failed to check 2FA status', err);
      }
    };
    if (user) check2FAStatus();
  }, [user]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const handleEnable2FA = async () => {
    setIs2FALoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
      if (error) throw error;
      setTotpUri(data.totp.uri);
      setFactorId(data.id);
      setShowEnrollStep(true);

      // Create challenge
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: data.id });
      if (challengeError) throw challengeError;
      setChallengeId(challengeData.id);
    } catch (err: any) {
      toast.error(err.message || 'Failed to start 2FA setup');
    } finally {
      setIs2FALoading(false);
    }
  };

  const handleVerify2FA = async () => {
    if (verifyCode.length !== 6) {
      toast.error('Enter a 6-digit code');
      return;
    }
    setIs2FALoading(true);
    try {
      const { error } = await supabase.auth.mfa.verify({ factorId, challengeId, code: verifyCode });
      if (error) throw error;
      toast.success('2FA enabled successfully!');
      setIs2FAEnabled(true);
      setShowEnrollStep(false);
      setVerifyCode('');
    } catch (err: any) {
      toast.error(err.message || 'Invalid code');
    } finally {
      setIs2FALoading(false);
    }
  };

  const handleDisable2FA = async () => {
    setIs2FALoading(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      toast.success('2FA disabled');
      setIs2FAEnabled(false);
      setFactorId('');
      setShowEnrollStep(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to disable 2FA');
    } finally {
      setIs2FALoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setIsChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success('Password changed successfully');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to change password');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const PageContent = () => (
    <div className="space-y-6">
      {/* 2FA Section */}
      <div className="rounded-xl bg-card border border-border/50 p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${is2FAEnabled ? 'bg-green-500/20' : 'bg-destructive/20'}`}>
            {is2FAEnabled ? <ShieldCheck className="w-5 h-5 text-green-500" /> : <Smartphone className="w-5 h-5 text-destructive" />}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-foreground">Two-Factor Authentication</h3>
            <p className="text-sm text-muted-foreground">
              {is2FAEnabled ? 'Your account is protected with 2FA' : 'Add extra security with authenticator app'}
            </p>
          </div>
        </div>

        {!is2FAEnabled && !showEnrollStep && (
          <Button onClick={handleEnable2FA} disabled={is2FALoading} className="w-full" variant="outline">
            {is2FALoading ? (
              <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full mr-2" />
            ) : (
              <ShieldCheck className="w-4 h-4 mr-2" />
            )}
            Enable 2FA
          </Button>
        )}

        {showEnrollStep && !is2FAEnabled && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)</p>
            <div className="flex justify-center p-4 bg-white rounded-lg">
              <QRCodeSVG value={totpUri} size={180} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="verifyCode">Enter 6-digit code</Label>
              <Input
                id="verifyCode"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="text-center text-lg tracking-widest"
                maxLength={6}
              />
            </div>
            <Button onClick={handleVerify2FA} disabled={is2FALoading || verifyCode.length !== 6} className="w-full">
              {is2FALoading ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" /> : null}
              Verify & Enable
            </Button>
          </div>
        )}

        {is2FAEnabled && (
          <Button onClick={handleDisable2FA} disabled={is2FALoading} className="w-full" variant="destructive">
            {is2FALoading ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" /> : <ShieldOff className="w-4 h-4 mr-2" />}
            Disable 2FA
          </Button>
        )}
      </div>

      {/* Change Password Section */}
      <div className="rounded-xl bg-card border border-border/50 p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Change Password</h3>
            <p className="text-sm text-muted-foreground">Keep your account secure</p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="newPassword">New Password</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
            />
          </div>

          <Button 
            type="submit" 
            disabled={isChangingPassword || !newPassword || !confirmPassword}
            className="w-full"
          >
            {isChangingPassword ? (
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
            ) : (
              <Shield className="w-4 h-4 mr-2" />
            )}
            Change Password
          </Button>
        </form>
      </div>

      {/* Security Info */}
      <div className="rounded-xl bg-muted/50 border border-border/50 p-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-muted-foreground mt-0.5" />
          <div>
            <h4 className="font-medium text-foreground mb-1">Security Tips</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Use a strong password</li>
              <li>• Never share your password with anyone</li>
              <li>• Change your password regularly</li>
              <li>• Enable Two-Factor Authentication for extra security</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Security" description="Manage your security settings, change password and enable 2FA." path="/security" noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />




      {/* Mobile Layout */}
      <div className="lg:hidden pb-20 pt-16">
        <div className="p-4">
          <PageContent />
        </div>
        
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Security</h1>
            <p className="text-muted-foreground">Manage your account security settings</p>
          </div>
          <div className="max-w-2xl">
            <PageContent />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Security;
