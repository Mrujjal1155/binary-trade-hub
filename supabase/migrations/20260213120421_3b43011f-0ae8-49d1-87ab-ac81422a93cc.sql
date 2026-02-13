
-- Allow authenticated users to view referral settings (commission rates)
DROP POLICY IF EXISTS "Only admins can view referral settings" ON public.referral_settings;

CREATE POLICY "Authenticated users can view referral settings"
ON public.referral_settings
FOR SELECT
USING (auth.uid() IS NOT NULL);
