import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, FileText, CheckCircle, XCircle, Clock, Camera } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface KYCSubmission {
  id: string;
  document_type: string;
  document_number: string;
  front_image_url: string;
  back_image_url: string | null;
  selfie_url: string | null;
  full_name: string;
  date_of_birth: string | null;
  address: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
}

const KYCSubmission: React.FC = () => {
  const { isAuthenticated, isLoading, user, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [documentType, setDocumentType] = useState('nid');
  const [documentNumber, setDocumentNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [frontImage, setFrontImage] = useState<File | null>(null);
  const [backImage, setBackImage] = useState<File | null>(null);
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch existing KYC submission
  const { data: existingSubmission, isLoading: isLoadingSubmission } = useQuery({
    queryKey: ['kyc-submission', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('kyc_submissions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as KYCSubmission | null;
    },
    enabled: !!user
  });

  useEffect(() => {
    if (profile?.full_name) {
      setFullName(profile.full_name);
    }
  }, [profile]);

  if (isLoading || isLoadingSubmission) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${user!.id}/${folder}/${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('kyc-documents')
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from('kyc-documents')
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!frontImage) {
      toast.error('ডকুমেন্টের সামনের ছবি আপলোড করুন');
      return;
    }

    if (!documentNumber.trim()) {
      toast.error('ডকুমেন্ট নম্বর লিখুন');
      return;
    }

    if (!fullName.trim()) {
      toast.error('পূর্ণ নাম লিখুন');
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload images
      const frontImageUrl = await uploadFile(frontImage, 'front');
      const backImageUrl = backImage ? await uploadFile(backImage, 'back') : null;
      const selfieUrl = selfieImage ? await uploadFile(selfieImage, 'selfie') : null;

      // Create submission
      const { error } = await supabase
        .from('kyc_submissions')
        .insert({
          user_id: user!.id,
          document_type: documentType,
          document_number: documentNumber,
          front_image_url: frontImageUrl,
          back_image_url: backImageUrl,
          selfie_url: selfieUrl,
          full_name: fullName,
          date_of_birth: dateOfBirth || null,
          address: address || null
        });

      if (error) throw error;

      toast.success('KYC সাবমিশন সফল হয়েছে! রিভিউ হলে জানানো হবে।');
      queryClient.invalidateQueries({ queryKey: ['kyc-submission'] });
    } catch (error: any) {
      console.error('KYC submission error:', error);
      toast.error(error.message || 'সাবমিশন করতে সমস্যা হয়েছে');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-chart-up/20 text-chart-up border-chart-up/30"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge className="bg-accent/30 text-accent-foreground border-accent/40"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
    }
  };

  const canSubmit = !existingSubmission || existingSubmission.status === 'rejected';

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">KYC Verification</h1>
        </div>
      </header>

      <div className="p-4 space-y-6">
        {/* Existing Submission Status */}
        {existingSubmission && (
          <div className="rounded-xl bg-card border border-border/50 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">আপনার KYC Status</h3>
              {getStatusBadge(existingSubmission.status)}
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ডকুমেন্ট টাইপ</span>
                <span className="text-foreground capitalize">{existingSubmission.document_type === 'nid' ? 'NID' : existingSubmission.document_type === 'passport' ? 'Passport' : 'Driving License'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">সাবমিশন তারিখ</span>
                <span className="text-foreground">{new Date(existingSubmission.created_at).toLocaleDateString('bn-BD')}</span>
              </div>
              {existingSubmission.admin_note && (
                <div className="mt-3 p-3 rounded-lg bg-muted/50">
                  <p className="text-xs text-muted-foreground mb-1">Admin মন্তব্য:</p>
                  <p className="text-sm text-foreground">{existingSubmission.admin_note}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submission Form */}
        {canSubmit ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Document Type */}
            <div className="rounded-xl bg-card border border-border/50 p-4 space-y-4">
              <h3 className="font-semibold text-foreground">ডকুমেন্ট তথ্য</h3>
              
              <div className="space-y-2">
                <Label>ডকুমেন্ট টাইপ</Label>
                <Select value={documentType} onValueChange={setDocumentType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nid">জাতীয় পরিচয়পত্র (NID)</SelectItem>
                    <SelectItem value="passport">পাসপোর্ট</SelectItem>
                    <SelectItem value="driving_license">ড্রাইভিং লাইসেন্স</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="docNumber">ডকুমেন্ট নম্বর *</Label>
                <Input
                  id="docNumber"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  placeholder="আপনার ডকুমেন্ট নম্বর লিখুন"
                  required
                />
              </div>
            </div>

            {/* Personal Info */}
            <div className="rounded-xl bg-card border border-border/50 p-4 space-y-4">
              <h3 className="font-semibold text-foreground">ব্যক্তিগত তথ্য</h3>
              
              <div className="space-y-2">
                <Label htmlFor="fullName">পূর্ণ নাম (ডকুমেন্ট অনুযায়ী) *</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dob">জন্ম তারিখ</Label>
                <Input
                  id="dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">ঠিকানা</Label>
                <Textarea
                  id="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="আপনার সম্পূর্ণ ঠিকানা"
                  rows={2}
                />
              </div>
            </div>

            {/* Document Images */}
            <div className="rounded-xl bg-card border border-border/50 p-4 space-y-4">
              <h3 className="font-semibold text-foreground">ডকুমেন্টের ছবি</h3>
              
              {/* Front Image */}
              <div className="space-y-2">
                <Label>সামনের দিক *</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                  {frontImage ? (
                    <div className="space-y-2">
                      <img 
                        src={URL.createObjectURL(frontImage)} 
                        alt="Front" 
                        className="max-h-32 mx-auto rounded"
                      />
                      <p className="text-sm text-muted-foreground">{frontImage.name}</p>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => setFrontImage(null)}
                      >
                        পরিবর্তন করুন
                      </Button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">ক্লিক করে আপলোড করুন</p>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setFrontImage(e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Back Image */}
              <div className="space-y-2">
                <Label>পিছনের দিক (ঐচ্ছিক)</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                  {backImage ? (
                    <div className="space-y-2">
                      <img 
                        src={URL.createObjectURL(backImage)} 
                        alt="Back" 
                        className="max-h-32 mx-auto rounded"
                      />
                      <p className="text-sm text-muted-foreground">{backImage.name}</p>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => setBackImage(null)}
                      >
                        পরিবর্তন করুন
                      </Button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">ক্লিক করে আপলোড করুন</p>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setBackImage(e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Selfie */}
              <div className="space-y-2">
                <Label>সেলফি ডকুমেন্টসহ (ঐচ্ছিক)</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                  {selfieImage ? (
                    <div className="space-y-2">
                      <img 
                        src={URL.createObjectURL(selfieImage)} 
                        alt="Selfie" 
                        className="max-h-32 mx-auto rounded"
                      />
                      <p className="text-sm text-muted-foreground">{selfieImage.name}</p>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelfieImage(null)}
                      >
                        পরিবর্তন করুন
                      </Button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <Camera className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">ডকুমেন্ট হাতে ধরে সেলফি</p>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setSelfieImage(e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
              ) : (
                <FileText className="w-4 h-4 mr-2" />
              )}
              KYC সাবমিট করুন
            </Button>
          </form>
        ) : (
          <div className="rounded-xl bg-muted/50 border border-border/50 p-6 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-chart-up mb-3" />
            <h3 className="font-semibold text-foreground mb-2">KYC প্রক্রিয়াধীন</h3>
            <p className="text-sm text-muted-foreground">
              আপনার KYC সাবমিশন রিভিউ করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।
            </p>
          </div>
        )}
      </div>

      <TradingBottomNav />
    </div>
  );
};

export default KYCSubmission;
