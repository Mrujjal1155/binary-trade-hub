-- Fix: Restrict referral_settings to authenticated users only
-- This prevents competitors from viewing commission structure

-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can view referral settings" ON referral_settings;

-- Create new policy that requires authentication
CREATE POLICY "Authenticated users can view referral settings"
ON referral_settings FOR SELECT
TO authenticated
USING (true);