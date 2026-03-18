import React, { useState, useEffect, useRef } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Shield, Save, Camera, Loader2, Globe, Hash, CheckCircle, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { countries } from '@/data/countries';

const Profile: React.FC = () => {
  const { isAuthenticated, isLoading, user, profile } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [showOtpDialog, setShowOtpDialog] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  
  const [formData, setFormData] = useState({
    full_name: '',
    nickname: '',
    email: '',
    phone_number: '',
    address: '',
    country_code: ''
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        nickname: (profile as any).nickname || '',
        email: profile.email || user?.email || '',
        phone_number: (profile as any).phone_number || '',
        address: (profile as any).address || '',
        country_code: profile.country_code || ''
      });
      setAvatarUrl(profile.avatar_url);
      setEmailVerified(!!(profile as any).email_verified);
    }
  }, [profile, user]);

  const handleSendVerifyOtp = async () => {
    if (!user?.email) return;
    setIsSendingOtp(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: user.email,
        options: { shouldCreateUser: false },
      });
      if (error) throw error;
      setShowOtpDialog(true);
      toast.success('Verification code sent to your email!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send verification code');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!user?.email || !otpCode.trim()) return;
    setIsVerifyingOtp(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: user.email,
        token: otpCode.trim(),
        type: 'email',
      });
      if (error) throw error;
      
      // Mark email as verified in profile
      await supabase.from('profiles').update({ email_verified: true } as any).eq('id', user.id);
      setEmailVerified(true);
      setShowOtpDialog(false);
      setOtpCode('');
      toast.success('Email verified successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Invalid verification code');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const newAvatarUrl = `${publicUrl}?t=${Date.now()}`;

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: newAvatarUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      setAvatarUrl(newAvatarUrl);
      toast.success('Avatar updated successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload avatar');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          nickname: formData.nickname || null,
          phone_number: formData.phone_number,
          address: formData.address,
          country_code: formData.country_code || null
        })
        .eq('id', user.id);

      if (error) throw error;

      toast.success('Profile updated successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const getKycBadge = () => {
    const status = profile?.kyc_status || 'none';
    switch (status) {
      case 'verified':
        return <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/10 text-red-400 border-red-500/20">Rejected</Badge>;
      default:
        return <Badge className="bg-muted/30 text-muted-foreground border-border/15">Not Submitted</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Profile" description="Manage your profile information and account details." path="/profile" noIndex />
      <AppSidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />

      <div className={`transition-all duration-300 pt-16 pb-20 lg:pb-0 lg:pt-0 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-3 lg:p-6 space-y-3 lg:space-y-5 max-w-[800px] mx-auto">
          {/* Page Header */}
          <div>
            <h1 className="text-lg lg:text-2xl font-bold text-foreground flex items-center gap-2">
              <User className="w-5 h-5 lg:w-6 lg:h-6 text-primary" /> Profile
            </h1>
            <p className="text-xs lg:text-sm text-muted-foreground/60 mt-0.5">Manage your personal information</p>
          </div>

          {/* Avatar Card */}
          <div className="relative overflow-hidden rounded-2xl border border-border/15 bg-card/40 backdrop-blur-sm p-6">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/5 to-transparent rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex flex-col items-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center border border-primary/15 overflow-hidden shadow-lg shadow-primary/5">
                  {isUploadingAvatar ? (
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  ) : avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl font-bold text-primary">
                      {formData.full_name?.charAt(0) || user?.email?.charAt(0) || '?'}
                    </span>
                  )}
                </div>
                <button 
                  onClick={handleAvatarClick}
                  disabled={isUploadingAvatar}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  <Camera className="w-4 h-4 text-primary-foreground" />
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-foreground">{formData.full_name || 'User'}</h2>
              <p className="text-sm text-muted-foreground/60">{formData.email}</p>
              <p className="text-[10px] text-muted-foreground/40 mt-1">Tap camera icon to change avatar</p>
            </div>
          </div>

          {/* KYC Status */}
          <button 
            onClick={() => navigate('/kyc')}
            className="w-full rounded-2xl bg-card/40 backdrop-blur-sm border border-border/15 p-4 text-left hover:bg-muted/15 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground text-sm">KYC Verification</h3>
                  <p className="text-[11px] text-muted-foreground/60">Tap to submit or check status</p>
                </div>
              </div>
              {getKycBadge()}
            </div>
          </button>

          {/* Profile Form */}
          <div className="rounded-2xl bg-card/40 backdrop-blur-sm border border-border/15 p-4 lg:p-6 space-y-4">
            <h3 className="text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">Personal Information</h3>
            
            <div className="space-y-2">
              <Label htmlFor="fullName" className="flex items-center gap-2 text-xs font-medium text-foreground/80">
                <User className="w-3.5 h-3.5 text-muted-foreground/50" />
                Full Name
              </Label>
              <Input id="fullName" value={formData.full_name} onChange={(e) => handleInputChange('full_name', e.target.value)} placeholder="Enter your full name" className="rounded-xl bg-background/30 border-border/15 focus:border-primary/30" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nickname" className="flex items-center gap-2 text-xs font-medium text-foreground/80">
                <Hash className="w-3.5 h-3.5 text-muted-foreground/50" />
                Nickname
              </Label>
              <Input id="nickname" value={formData.nickname} onChange={(e) => handleInputChange('nickname', e.target.value)} placeholder="Enter your nickname (shown on leaderboard)" className="rounded-xl bg-background/30 border-border/15 focus:border-primary/30" />
              <p className="text-[10px] text-muted-foreground/50">This name will be displayed on the leaderboard</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2 text-xs font-medium text-foreground/80">
                <Mail className="w-3.5 h-3.5 text-muted-foreground/50" />
                Email
              </Label>
              <div className="flex gap-2">
                <Input id="email" value={formData.email} disabled className="bg-muted/15 rounded-xl border-border/10 flex-1" />
                {emailVerified ? (
                  <Badge className="bg-chart-up/10 text-chart-up border-chart-up/20 h-10 px-3 flex items-center gap-1.5 shrink-0">
                    <CheckCircle className="w-3.5 h-3.5" /> Verified
                  </Badge>
                ) : (
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    className="h-10 rounded-xl border-primary/30 text-primary hover:bg-primary/10 shrink-0"
                    onClick={handleSendVerifyOtp}
                    disabled={isSendingOtp}
                  >
                    {isSendingOtp ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Send className="w-3.5 h-3.5 mr-1.5" />}
                    Verify
                  </Button>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground/50">
                {emailVerified ? 'Your email is verified' : 'Verify your email to submit KYC'}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2 text-xs font-medium text-foreground/80">
                <Phone className="w-3.5 h-3.5 text-muted-foreground/50" />
                Phone Number
              </Label>
              <Input id="phone" type="tel" value={formData.phone_number} onChange={(e) => handleInputChange('phone_number', e.target.value)} placeholder="Enter your phone number" className="rounded-xl bg-background/30 border-border/15 focus:border-primary/30" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country" className="flex items-center gap-2 text-xs font-medium text-foreground/80">
                <Globe className="w-3.5 h-3.5 text-muted-foreground/50" />
                Country
              </Label>
              <Select value={formData.country_code} onValueChange={(value) => handleInputChange('country_code', value)}>
                <SelectTrigger className="rounded-xl bg-background/30 border-border/15">
                  <SelectValue placeholder="Select your country">
                    {formData.country_code && (
                      <div className="flex items-center gap-2">
                        <img src={`https://flagcdn.com/w20/${formData.country_code.toLowerCase()}.png`} alt="" className="w-5 h-3.5 object-cover rounded-sm" />
                        {countries.find(c => c.code === formData.country_code)?.name}
                      </div>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <div className="flex items-center gap-2">
                        <img src={`https://flagcdn.com/w20/${country.code}.png`} alt="" className="w-5 h-3.5 object-cover rounded-sm" />
                        {country.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-2 text-xs font-medium text-foreground/80">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground/50" />
                Address
              </Label>
              <Textarea id="address" value={formData.address} onChange={(e) => handleInputChange('address', e.target.value)} placeholder="Enter your full address" rows={3} className="rounded-xl bg-background/30 border-border/15 focus:border-primary/30" />
            </div>

            <Button onClick={handleSave} disabled={isSaving} className="w-full rounded-xl h-11 shadow-lg shadow-primary/10 mt-2">
              {isSaving ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>

          {/* Account Info */}
          <div className="rounded-2xl bg-background/30 border border-border/10 p-4">
            <h4 className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-wider mb-3">Account Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground/60">User ID</span>
                <span className="text-foreground font-mono text-xs">{user?.id?.slice(0, 8)}...</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground/60">Member Since</span>
                <span className="text-foreground">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Email OTP Verification Dialog */}
      <Dialog open={showOtpDialog} onOpenChange={setShowOtpDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">Verify Your Email</DialogTitle>
            <DialogDescription className="text-center">
              A verification code has been sent to <strong>{formData.email}</strong>. Enter it below.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Input
              placeholder="Enter 6-digit code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              maxLength={6}
              className="text-center text-lg tracking-widest h-12"
            />
            <Button 
              onClick={handleVerifyOtp} 
              disabled={isVerifyingOtp || otpCode.length < 6} 
              className="w-full h-11"
            >
              {isVerifyingOtp ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
              Verify Email
            </Button>
            <Button variant="ghost" className="w-full text-muted-foreground text-sm" onClick={handleSendVerifyOtp} disabled={isSendingOtp}>
              {isSendingOtp ? 'Sending...' : 'Resend Code'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
