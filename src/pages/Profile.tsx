import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Mail, Phone, MapPin, Shield, Save, Camera } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const Profile: React.FC = () => {
  const { isAuthenticated, isLoading, user, profile } = useAuth();
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    address: ''
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        email: profile.email || user?.email || '',
        phone_number: (profile as any).phone_number || '',
        address: (profile as any).address || ''
      });
    }
  }, [profile, user]);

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

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          phone_number: formData.phone_number,
          address: formData.address
        })
        .eq('id', user.id);

      if (error) throw error;

      toast.success('প্রোফাইল সফলভাবে আপডেট হয়েছে');
    } catch (error: any) {
      toast.error(error.message || 'প্রোফাইল আপডেট করতে সমস্যা হয়েছে');
    } finally {
      setIsSaving(false);
    }
  };

  const getKycBadge = () => {
    const status = profile?.kyc_status || 'none';
    switch (status) {
      case 'verified':
        return <Badge className="bg-chart-up/20 text-chart-up border-chart-up/30">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-accent/30 text-accent-foreground border-accent/40">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Rejected</Badge>;
      default:
        return <Badge className="bg-muted text-muted-foreground border-border">Not Submitted</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Profile</h1>
        </div>
      </header>

      <div className="p-4 space-y-6">
        {/* Profile Avatar Section */}
        <div className="flex flex-col items-center py-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center border-4 border-card">
              {profile?.avatar_url ? (
                <img 
                  src={profile.avatar_url} 
                  alt="Avatar" 
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-primary">
                  {formData.full_name?.charAt(0) || user?.email?.charAt(0) || '?'}
                </span>
              )}
            </div>
            <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-lg">
              <Camera className="w-4 h-4 text-primary-foreground" />
            </button>
          </div>
          <h2 className="mt-3 text-xl font-bold text-foreground">{formData.full_name || 'User'}</h2>
          <p className="text-sm text-muted-foreground">{formData.email}</p>
        </div>

        {/* KYC Status */}
        <button 
          onClick={() => navigate('/kyc')}
          className="w-full rounded-xl bg-card border border-border/50 p-4 text-left hover:bg-secondary/30 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">KYC Status</h3>
                <p className="text-sm text-muted-foreground">ট্যাপ করে KYC সাবমিট করুন</p>
              </div>
            </div>
            {getKycBadge()}
          </div>
        </button>

        {/* Profile Form */}
        <div className="rounded-xl bg-card border border-border/50 p-4 space-y-4">
          <h3 className="font-semibold text-foreground mb-4">ব্যক্তিগত তথ্য</h3>
          
          {/* Full Name */}
          <div className="space-y-2">
            <Label htmlFor="fullName" className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              পূর্ণ নাম
            </Label>
            <Input
              id="fullName"
              value={formData.full_name}
              onChange={(e) => handleInputChange('full_name', e.target.value)}
              placeholder="আপনার পূর্ণ নাম লিখুন"
            />
          </div>

          {/* Email (Read-only) */}
          <div className="space-y-2">
            <Label htmlFor="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-muted-foreground" />
              ইমেইল
            </Label>
            <Input
              id="email"
              value={formData.email}
              disabled
              className="bg-muted/50"
            />
            <p className="text-xs text-muted-foreground">ইমেইল পরিবর্তন করা যাবে না</p>
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              মোবাইল নম্বর
            </Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone_number}
              onChange={(e) => handleInputChange('phone_number', e.target.value)}
              placeholder="আপনার মোবাইল নম্বর লিখুন"
            />
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              ঠিকানা
            </Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              placeholder="আপনার সম্পূর্ণ ঠিকানা লিখুন"
              rows={3}
            />
          </div>

          {/* Save Button */}
          <Button 
            onClick={handleSave}
            disabled={isSaving}
            className="w-full mt-4"
          >
            {isSaving ? (
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            সেভ করুন
          </Button>
        </div>

        {/* Account Info */}
        <div className="rounded-xl bg-muted/50 border border-border/50 p-4">
          <h4 className="font-medium text-foreground mb-3">একাউন্ট তথ্য</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">User ID</span>
              <span className="text-foreground font-mono text-xs">{user?.id?.slice(0, 8)}...</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">সদস্য হয়েছেন</span>
              <span className="text-foreground">
                {profile?.created_at ? new Date(profile.created_at).toLocaleDateString('bn-BD') : '-'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <TradingBottomNav />
    </div>
  );
};

export default Profile;
