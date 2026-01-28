-- Create storage bucket for KYC documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('kyc-documents', 'kyc-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Create KYC submissions table
CREATE TABLE IF NOT EXISTS public.kyc_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_type text NOT NULL CHECK (document_type IN ('nid', 'passport', 'driving_license')),
  document_number text NOT NULL,
  front_image_url text NOT NULL,
  back_image_url text,
  selfie_url text,
  full_name text NOT NULL,
  date_of_birth date,
  address text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.kyc_submissions ENABLE ROW LEVEL SECURITY;

-- Users can view their own submissions
CREATE POLICY "Users can view own KYC submissions"
ON public.kyc_submissions FOR SELECT
USING (auth.uid() = user_id);

-- Users can create submissions (only if they don't have a pending/approved one)
CREATE POLICY "Users can create KYC submissions"
ON public.kyc_submissions FOR INSERT
WITH CHECK (
  auth.uid() = user_id AND
  NOT EXISTS (
    SELECT 1 FROM public.kyc_submissions 
    WHERE user_id = auth.uid() 
    AND status IN ('pending', 'approved')
  )
);

-- Admins can view all submissions
CREATE POLICY "Admins can view all KYC submissions"
ON public.kyc_submissions FOR SELECT
USING (is_admin());

-- Admins can update submissions (approve/reject)
CREATE POLICY "Admins can update KYC submissions"
ON public.kyc_submissions FOR UPDATE
USING (is_admin());

-- Storage policies for KYC documents bucket
CREATE POLICY "Users can upload KYC documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'kyc-documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view own KYC documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'kyc-documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can view all KYC documents"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'kyc-documents' AND
  is_admin()
);

-- Trigger to update updated_at
CREATE TRIGGER update_kyc_submissions_updated_at
BEFORE UPDATE ON public.kyc_submissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update profile KYC status when submission is approved/rejected
CREATE OR REPLACE FUNCTION public.update_profile_kyc_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.profiles SET kyc_status = 'verified' WHERE id = NEW.user_id;
  ELSIF NEW.status = 'rejected' AND OLD.status != 'rejected' THEN
    UPDATE public.profiles SET kyc_status = 'rejected' WHERE id = NEW.user_id;
  ELSIF NEW.status = 'pending' THEN
    UPDATE public.profiles SET kyc_status = 'pending' WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to sync KYC status with profiles
CREATE TRIGGER sync_kyc_status_to_profile
AFTER INSERT OR UPDATE ON public.kyc_submissions
FOR EACH ROW
EXECUTE FUNCTION public.update_profile_kyc_status();