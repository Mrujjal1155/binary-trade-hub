-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view referral settings" ON public.referral_settings;

-- Create new restrictive policy - only admins can view
CREATE POLICY "Only admins can view referral settings"
ON public.referral_settings
FOR SELECT
TO authenticated
USING (public.is_admin());