import React, { useState, useEffect, useRef } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Shield, Save, Camera, Loader2, Globe, Hash } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
    }
  }, [profile, user]);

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
        return <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/15 text-red-400 border-red-500/30">Rejected</Badge>;
      default:
        return <Badge className="bg-muted text-muted-foreground border-border">Not Submitted</Badge>;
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
        <main className="p-4 lg:p-6 space-y-4 lg:space-y-6 max-w-[800px] mx-auto">
          {/* Page Header */}
          <div>
            <h1 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-2"><User className="w-5 h-5 lg:w-6 lg:h-6 text-primary" /> Profile</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage your personal information</p>
          </div>

          {/* Avatar Card */}
          <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-6">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/5 to-transparent rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="relative flex flex-col items-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border-2 border-primary/20 overflow-hidden shadow-lg shadow-primary/10">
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
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30 hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  <Camera className="w-4 h-4 text-primary-foreground" />
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-foreground">{formData.full_name || 'User'}</h2>
              <p className="text-sm text-muted-foreground">{formData.email}</p>
              <p className="text-xs text-muted-foreground mt-1">Tap camera icon to change avatar</p>
            </div>
          </div>

          {/* KYC Status */}
          <button 
            onClick={() => navigate('/kyc')}
            className="w-full rounded-2xl bg-card/60 backdrop-blur-sm border border-border/50 p-4 text-left hover:bg-muted/30 transition-colors group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground text-sm">KYC Verification</h3>
                  <p className="text-xs text-muted-foreground">Tap to submit or check status</p>
                </div>
              </div>
              {getKycBadge()}
            </div>
          </button>

          {/* Profile Form */}
          <div className="rounded-2xl bg-card/60 backdrop-blur-sm border border-border/50 p-4 lg:p-6 space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Personal Information</h3>
            
            <div className="space-y-2">
              <Label htmlFor="fullName" className="flex items-center gap-2 text-xs font-medium">
                <User className="w-3.5 h-3.5 text-muted-foreground" />
                Full Name
              </Label>
              <Input id="fullName" value={formData.full_name} onChange={(e) => handleInputChange('full_name', e.target.value)} placeholder="Enter your full name" className="rounded-xl" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nickname" className="flex items-center gap-2 text-xs font-medium">
                <Hash className="w-3.5 h-3.5 text-muted-foreground" />
                Nickname
              </Label>
              <Input id="nickname" value={formData.nickname} onChange={(e) => handleInputChange('nickname', e.target.value)} placeholder="Enter your nickname (shown on leaderboard)" className="rounded-xl" />
              <p className="text-xs text-muted-foreground">This name will be displayed on the leaderboard</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2 text-xs font-medium">
                <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                Email
              </Label>
              <Input id="email" value={formData.email} disabled className="bg-muted/30 rounded-xl" />
              <p className="text-xs text-muted-foreground">Email cannot be changed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2 text-xs font-medium">
                <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                Phone Number
              </Label>
              <Input id="phone" type="tel" value={formData.phone_number} onChange={(e) => handleInputChange('phone_number', e.target.value)} placeholder="Enter your phone number" className="rounded-xl" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country" className="flex items-center gap-2 text-xs font-medium">
                <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                Country
              </Label>
              <Select value={formData.country_code} onValueChange={(value) => handleInputChange('country_code', value)}>
                <SelectTrigger className="rounded-xl">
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
              <Label htmlFor="address" className="flex items-center gap-2 text-xs font-medium">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                Address
              </Label>
              <Textarea id="address" value={formData.address} onChange={(e) => handleInputChange('address', e.target.value)} placeholder="Enter your full address" rows={3} className="rounded-xl" />
            </div>

            <Button onClick={handleSave} disabled={isSaving} className="w-full rounded-xl h-11 shadow-lg shadow-primary/20 mt-2">
              {isSaving ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>

          {/* Account Info */}
          <div className="rounded-2xl bg-muted/20 border border-border/50 p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Account Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">User ID</span>
                <span className="text-foreground font-mono text-xs">{user?.id?.slice(0, 8)}...</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Member Since</span>
                <span className="text-foreground">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '-'}
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Profile;