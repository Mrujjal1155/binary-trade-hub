import React, { useState, useEffect } from 'react';
import PageSEO from '@/components/PageSEO';
import { Navigate, useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, XCircle, Clock, Camera, Shield, AlertTriangle, Info, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import AppSidebar from '@/components/dashboard/AppSidebar';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { countries } from '@/data/countries';
import { useFeatureToggles } from '@/hooks/useFeatureToggles';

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
  country: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
}

const STEPS = [
  { id: 1, label: 'Document Info' },
  { id: 2, label: 'Personal Details' },
  { id: 3, label: 'Upload Documents' },
];

const KYCSubmission: React.FC = () => {
  const { isAuthenticated, isLoading, user, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const { data: featureToggles } = useFeatureToggles();

  const [documentType, setDocumentType] = useState('nid');
  const [documentNumber, setDocumentNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('');
  const [frontImage, setFrontImage] = useState<File | null>(null);
  const [backImage, setBackImage] = useState<File | null>(null);
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check profile completeness
  const isProfileComplete = !!(profile?.full_name && (profile as any).phone_number && profile.country_code);
  const isEmailVerified = !!(profile as any)?.email_verified;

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
    if (profile?.full_name) setFullName(profile.full_name);
  }, [profile]);

  if (isLoading || isLoadingSubmission) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" />;

  if (featureToggles && !featureToggles.kyc_enabled) {
    return (
      <div className="min-h-screen bg-background">
        <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
        <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'} pt-16 lg:pt-0`}>
          <main className="p-6 flex items-center justify-center min-h-screen">
            <div className="text-center max-w-md">
              <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">KYC Verification Unavailable</h2>
              <p className="text-sm text-muted-foreground">KYC verification is currently disabled. Please try again later.</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${user!.id}/${folder}/${Date.now()}.${fileExt}`;
    const { error: uploadError } = await supabase.storage.from('kyc-documents').upload(fileName, file);
    if (uploadError) throw uploadError;
    return fileName;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!frontImage) { toast.error('Please upload the front side of your document'); return; }
    if (!documentNumber.trim()) { toast.error('Please enter your document number'); return; }
    if (!fullName.trim()) { toast.error('Please enter your full name'); return; }

    setIsSubmitting(true);
    try {
      const frontImageUrl = await uploadFile(frontImage, 'front');
      const backImageUrl = backImage ? await uploadFile(backImage, 'back') : null;
      const selfieUrl = selfieImage ? await uploadFile(selfieImage, 'selfie') : null;

      const { error } = await supabase.from('kyc_submissions').insert({
        user_id: user!.id,
        document_type: documentType,
        document_number: documentNumber,
        front_image_url: frontImageUrl,
        back_image_url: backImageUrl,
        selfie_url: selfieUrl,
        full_name: fullName,
        date_of_birth: dateOfBirth || null,
        address: address || null,
        country: country || null
      } as any);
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

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'approved': return { icon: CheckCircle, color: 'text-chart-up', bg: 'bg-chart-up/10', border: 'border-chart-up/20', label: 'Verified', description: 'Your identity has been successfully verified.' };
      case 'rejected': return { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', border: 'border-destructive/20', label: 'Rejected', description: 'Your submission was rejected. Please resubmit with correct documents.' };
      default: return { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', label: 'Under Review', description: 'Your documents are being reviewed. This usually takes 24-48 hours.' };
    }
  };

  const canSubmit = !existingSubmission || existingSubmission.status === 'rejected';
  const progress = (currentStep / STEPS.length) * 100;

  const canGoNext = () => {
    if (currentStep === 1) return documentNumber.trim().length > 0;
    if (currentStep === 2) return fullName.trim().length > 0;
    return !!frontImage;
  };

  const ImageUploadBox = ({ label, required, file, setFile, icon: Icon }: { label: string; required?: boolean; file: File | null; setFile: (f: File | null) => void; icon: React.ElementType }) => (
    <div className="space-y-2">
      <Label className="text-sm font-medium text-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div className={`relative group rounded-xl border-2 border-dashed transition-all duration-200 ${file ? 'border-primary/40 bg-primary/5' : 'border-border/60 hover:border-primary/30 hover:bg-muted/30'}`}>
        {file ? (
          <div className="p-3 flex items-center gap-3">
            <img src={URL.createObjectURL(file)} alt={label} className="w-16 h-16 object-cover rounded-lg border border-border/50" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => setFile(null)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <label className="cursor-pointer flex flex-col items-center justify-center py-8 px-4">
            <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-3 group-hover:bg-primary/10 transition-colors">
              <Icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <p className="text-sm font-medium text-foreground mb-1">Click to upload</p>
            <p className="text-xs text-muted-foreground">PNG, JPG up to 5MB</p>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
        )}
      </div>
    </div>
  );

  const pageContent = (
    <div className="space-y-6">
      {/* Status Banner */}
      {existingSubmission && (
        <div className={`rounded-xl ${getStatusConfig(existingSubmission.status).bg} border ${getStatusConfig(existingSubmission.status).border} p-5`}>
          <div className="flex items-start gap-4">
            {React.createElement(getStatusConfig(existingSubmission.status).icon, { className: `w-8 h-8 ${getStatusConfig(existingSubmission.status).color} shrink-0 mt-0.5` })}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-foreground text-lg">{getStatusConfig(existingSubmission.status).label}</h3>
                <Badge variant="outline" className={`${getStatusConfig(existingSubmission.status).color} border-current/30 text-xs`}>
                  {existingSubmission.status.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-3">{getStatusConfig(existingSubmission.status).description}</p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Document: </span>
                  <span className="text-foreground font-medium">{existingSubmission.document_type === 'nid' ? 'National ID' : existingSubmission.document_type === 'passport' ? 'Passport' : 'Driving License'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Submitted: </span>
                  <span className="text-foreground font-medium">{new Date(existingSubmission.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              {existingSubmission.admin_note && (
                <div className="mt-3 p-3 rounded-lg bg-background/50 border border-border/30">
                  <div className="flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
                    <p className="text-xs font-medium text-muted-foreground">Admin Note</p>
                  </div>
                  <p className="text-sm text-foreground">{existingSubmission.admin_note}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pre-requisite Checks */}
      {canSubmit && (!isProfileComplete || !isEmailVerified) && (
        <div className="rounded-xl bg-card border border-border/50 p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Complete These Steps First</h3>
              <p className="text-xs text-muted-foreground">You need to complete your profile and verify your email before submitting KYC.</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className={`flex items-center gap-3 p-3 rounded-lg border ${isProfileComplete ? 'border-chart-up/20 bg-chart-up/5' : 'border-border/50 bg-muted/10'}`}>
              {isProfileComplete ? (
                <CheckCircle className="w-5 h-5 text-chart-up shrink-0" />
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              )}
              <div className="flex-1">
                <p className={`text-sm font-medium ${isProfileComplete ? 'text-chart-up' : 'text-foreground'}`}>
                  Complete Profile Information
                </p>
                <p className="text-xs text-muted-foreground">Name, phone number, and country required</p>
              </div>
              {!isProfileComplete && (
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => navigate('/profile')}>
                  Go to Profile
                </Button>
              )}
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-lg border ${isEmailVerified ? 'border-chart-up/20 bg-chart-up/5' : 'border-border/50 bg-muted/10'}`}>
              {isEmailVerified ? (
                <CheckCircle className="w-5 h-5 text-chart-up shrink-0" />
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
              )}
              <div className="flex-1">
                <p className={`text-sm font-medium ${isEmailVerified ? 'text-chart-up' : 'text-foreground'}`}>
                  Verify Email Address
                </p>
                <p className="text-xs text-muted-foreground">Go to profile and click verify button next to email</p>
              </div>
              {!isEmailVerified && (
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => navigate('/profile')}>
                  Verify Email
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      {canSubmit && isProfileComplete && isEmailVerified ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step Progress */}
          <div className="rounded-xl bg-card border border-border/50 p-5">
            <div className="flex items-center justify-between mb-3">
              {STEPS.map((step, i) => (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(step.id)}
                    className={`flex items-center gap-2 transition-colors ${currentStep >= step.id ? 'text-primary' : 'text-muted-foreground'}`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      currentStep > step.id ? 'bg-primary text-primary-foreground' :
                      currentStep === step.id ? 'bg-primary text-primary-foreground ring-4 ring-primary/20' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {currentStep > step.id ? <CheckCircle className="w-4 h-4" /> : step.id}
                    </div>
                    <span className="text-xs font-medium hidden sm:block">{step.label}</span>
                  </button>
                  {i < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 rounded-full transition-colors ${currentStep > step.id ? 'bg-primary' : 'bg-border'}`} />
                  )}
                </React.Fragment>
              ))}
            </div>
            <Progress value={progress} className="h-1" />
          </div>

          {/* Step 1 - Document Info */}
          {currentStep === 1 && (
            <div className="rounded-xl bg-card border border-border/50 p-5 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Document Information</h3>
                  <p className="text-xs text-muted-foreground">Select and provide your document details</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Document Type</Label>
                  <Select value={documentType} onValueChange={setDocumentType}>
                    <SelectTrigger className="h-11">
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
                  <Label htmlFor="docNumber" className="text-sm font-medium">Document Number <span className="text-destructive">*</span></Label>
                  <Input id="docNumber" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Enter your document number" className="h-11" required />
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">Make sure the document number matches exactly as it appears on your ID.</p>
              </div>
            </div>
          )}

          {/* Step 2 - Personal Details */}
          {currentStep === 2 && (
            <div className="rounded-xl bg-card border border-border/50 p-5 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Personal Details</h3>
                  <p className="text-xs text-muted-foreground">Provide your personal information as per document</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-sm font-medium">Full Name (as per document) <span className="text-destructive">*</span></Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" className="h-11" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dob" className="text-sm font-medium">Date of Birth</Label>
                  <Input id="dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="h-11" />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Country</Label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select your country">
                        {country && (
                          <span className="flex items-center gap-2">
                            <img src={`https://flagcdn.com/20x15/${country}.png`} alt="" className="w-5 h-4 object-cover rounded-sm" />
                            {countries.find(c => c.code === country)?.name}
                          </span>
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          <span className="flex items-center gap-2">
                            <img src={`https://flagcdn.com/20x15/${c.code}.png`} alt="" className="w-5 h-4 object-cover rounded-sm" />
                            {c.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm font-medium">Address</Label>
                  <Textarea id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Enter your full address" rows={3} />
                </div>
              </div>
            </div>
          )}

          {/* Step 3 - Upload Documents */}
          {currentStep === 3 && (
            <div className="rounded-xl bg-card border border-border/50 p-5 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Upload className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Upload Documents</h3>
                  <p className="text-xs text-muted-foreground">Upload clear photos of your identification document</p>
                </div>
              </div>

              <div className="space-y-4">
                <ImageUploadBox label="Front Side" required file={frontImage} setFile={setFrontImage} icon={Upload} />
                <ImageUploadBox label="Back Side (Optional)" file={backImage} setFile={setBackImage} icon={Upload} />
                <ImageUploadBox label="Selfie with Document (Optional)" file={selfieImage} setFile={setSelfieImage} icon={Camera} />
              </div>

              <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
                <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground">Ensure all images are clear, well-lit, and all details are readable. Blurry images may lead to rejection.</p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3">
            {currentStep > 1 && (
              <Button type="button" variant="outline" className="flex-1 h-12" onClick={() => setCurrentStep(currentStep - 1)}>
                Previous
              </Button>
            )}
            {currentStep < 3 ? (
              <Button type="button" className="flex-1 h-12" disabled={!canGoNext()} onClick={() => setCurrentStep(currentStep + 1)}>
                Continue
              </Button>
            ) : (
              <Button type="submit" disabled={isSubmitting || !frontImage} className="flex-1 h-12 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70">
                {isSubmitting ? (
                  <div className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full mr-2" />
                ) : (
                  <Shield className="w-4 h-4 mr-2" />
                )}
                Submit for Verification
              </Button>
            )}
          </div>
        </form>
      ) : existingSubmission?.status === 'pending' ? (
        <div className="rounded-xl bg-card border border-border/50 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-yellow-500" />
          </div>
          <h3 className="font-semibold text-foreground text-lg mb-2">Verification In Progress</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Your documents are being reviewed by our team. You'll receive a notification once the process is complete.
          </p>
        </div>
      ) : existingSubmission?.status === 'approved' ? (
        <div className="rounded-xl bg-card border border-chart-up/20 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-chart-up/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-chart-up" />
          </div>
          <h3 className="font-semibold text-foreground text-lg mb-2">Identity Verified</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Your identity has been successfully verified. You now have full access to all platform features.
          </p>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="KYC Verification" description="Submit your identity documents for account verification." path="/kyc" noIndex />
      <AppSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      {/* Mobile Layout */}
      <div className="lg:hidden pb-20 pt-16">
        <div className="p-4">{pageContent}</div>
      </div>

      {/* Desktop Layout */}
      <div className={`hidden lg:block transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'}`}>
        <main className="p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">KYC Verification</h1>
              <p className="text-sm text-muted-foreground">Submit your identity documents for secure verification</p>
            </div>
          </div>
          <div className="max-w-2xl">{pageContent}</div>
        </main>
      </div>
    </div>
  );
};

export default KYCSubmission;
