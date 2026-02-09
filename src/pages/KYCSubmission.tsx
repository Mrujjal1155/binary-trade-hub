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
import AppSidebar from '@/components/dashboard/AppSidebar';
import TradingBottomNav from '@/components/trading/TradingBottomNav';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface KYCSubmissionData {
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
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
      return data as KYCSubmissionData | null;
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

    // Return the storage path (not public URL since bucket is private)
    // Signed URLs will be generated when viewing
    return fileName;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!frontImage) {
      toast.error('Please upload the front side of your document');
      return;
    }

    if (!documentNumber.trim()) {
      toast.error('Please enter your document number');
      return;
    }

    if (!fullName.trim()) {
      toast.error('Please enter your full name');
      return;
    }

    setIsSubmitting(true);
    try {
      const frontImageUrl = await uploadFile(frontImage, 'front');
      const backImageUrl = backImage ? await uploadFile(backImage, 'back') : null;
      const selfieUrl = selfieImage ? await uploadFile(selfieImage, 'selfie') : null;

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

      toast.success('KYC submitted successfully! You will be notified after review.');
      queryClient.invalidateQueries({ queryKey: ['kyc-submission'] });
    } catch (error: any) {
      console.error('KYC submission error:', error);
      toast.error(error.message || 'Failed to submit KYC');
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

  const PageContent = () => (
    <div className="space-y-6">
      {/* Existing Submission Status */}
      {existingSubmission && (
        <div className="rounded-xl bg-card border border-border/50 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">Your KYC Status</h3>
            {getStatusBadge(existingSubmission.status)}
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Document Type</span>
              <span className="text-foreground capitalize">{existingSubmission.document_type === 'nid' ? 'National ID' : existingSubmission.document_type === 'passport' ? 'Passport' : 'Driving License'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Submitted On</span>
              <span className="text-foreground">{new Date(existingSubmission.created_at).toLocaleDateString()}</span>
            </div>
            {existingSubmission.admin_note && (
              <div className="mt-3 p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground mb-1">Admin Note:</p>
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
            <h3 className="font-semibold text-foreground">Document Information</h3>
            
            <div className="space-y-2">
              <Label>Document Type</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nid">National ID (NID)</SelectItem>
                  <SelectItem value="passport">Passport</SelectItem>
                  <SelectItem value="driving_license">Driving License</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="docNumber">Document Number *</Label>
              <Input
                id="docNumber"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                placeholder="Enter your document number"
                required
              />
            </div>
          </div>

          {/* Personal Info */}
          <div className="rounded-xl bg-card border border-border/50 p-4 space-y-4">
            <h3 className="font-semibold text-foreground">Personal Information</h3>
            
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name (as per document) *</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dob">Date of Birth</Label>
              <Input
                id="dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your full address"
                rows={2}
              />
            </div>
          </div>

          {/* Document Images */}
          <div className="rounded-xl bg-card border border-border/50 p-4 space-y-4">
            <h3 className="font-semibold text-foreground">Document Images</h3>
            
            {/* Front Image */}
            <div className="space-y-2">
              <Label>Front Side *</Label>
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
                      Change
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload</p>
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
              <Label>Back Side (Optional)</Label>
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
                      Change
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload</p>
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
              <Label>Selfie with Document (Optional)</Label>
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
                      Change
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <Camera className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Take a selfie holding your document</p>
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
            Submit KYC
          </Button>
        </form>
      ) : (
        <div className="rounded-xl bg-muted/50 border border-border/50 p-6 text-center">
          <CheckCircle className="w-12 h-12 mx-auto text-chart-up mb-3" />
          <h3 className="font-semibold text-foreground mb-2">KYC Under Review</h3>
          <p className="text-sm text-muted-foreground">
            Your KYC submission is being reviewed. Please wait for approval.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <AppSidebar 
          collapsed={sidebarCollapsed} 
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
        />
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-card border-b border-border/50">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-lg hover:bg-secondary/50">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">KYC Verification</h1>
        </div>
      </header>

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20">
        <div className="p-4">
          <PageContent />
        </div>
        <TradingBottomNav />
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">KYC Verification</h1>
            <p className="text-muted-foreground">Submit your identity documents for verification</p>
          </div>
          <div className="max-w-2xl">
            <PageContent />
          </div>
        </main>
      </div>
    </div>
  );
};

export default KYCSubmission;
