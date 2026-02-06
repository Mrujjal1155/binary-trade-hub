-- =====================================================
-- SECURITY MIGRATION: Phase 2 - RLS & Settings Fixes
-- =====================================================

-- 1. Create security definer function for tournament participant check
-- This prevents infinite recursion in RLS policies
CREATE OR REPLACE FUNCTION public.is_tournament_participant(p_tournament_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM tournament_participants
    WHERE tournament_id = p_tournament_id 
    AND user_id = auth.uid()
  )
$$;

-- 2. Add is_public column to platform_settings
ALTER TABLE public.platform_settings 
ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;

-- 3. Mark public settings
UPDATE public.platform_settings 
SET is_public = true 
WHERE key IN ('feature_toggles', 'site_info', 'branding', 'maintenance_mode');

-- 4. Create validation function for referral codes (for public validation)
CREATE OR REPLACE FUNCTION public.validate_referral_code(p_code text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id FROM referral_codes 
  WHERE code = p_code 
  LIMIT 1
$$;

-- 5. Drop and recreate restrictive RLS policies

-- 5a. Fix platform_settings - only public settings visible to all
DROP POLICY IF EXISTS "Anyone can view settings" ON public.platform_settings;

CREATE POLICY "Public settings visible to all authenticated users"
ON public.platform_settings
FOR SELECT
TO authenticated
USING (is_public = true OR public.is_admin());

-- 5b. Fix referral_codes - users can only view their own code
DROP POLICY IF EXISTS "Anyone can view referral codes for validation" ON public.referral_codes;

CREATE POLICY "Users can view their own referral code"
ON public.referral_codes
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin());

-- 5c. Fix tournament_participants - use security definer function
DROP POLICY IF EXISTS "Users can view all participants in tournaments they joined" ON public.tournament_participants;

CREATE POLICY "Users can view tournament participants"
ON public.tournament_participants
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_tournament_participant(tournament_id) OR
  public.is_admin()
);

-- 6. Make ticket-attachments bucket private (files accessible via signed URLs)
UPDATE storage.buckets 
SET public = false 
WHERE id = 'ticket-attachments';

-- 7. Update storage policy for ticket-attachments to use signed URLs
DROP POLICY IF EXISTS "Authenticated users can view ticket attachments" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload ticket attachments" ON storage.objects;

-- Allow authenticated users to upload to ticket-attachments
CREATE POLICY "Users can upload ticket attachments"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'ticket-attachments');

-- Allow users to view their own ticket attachments (via owner path)
CREATE POLICY "Users can view own ticket attachments"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'ticket-attachments' AND (
    auth.uid()::text = (storage.foldername(name))[1] OR
    public.is_admin()
  )
);