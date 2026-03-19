
-- Add phone_verified and two_fa_enabled columns to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_verified boolean DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS two_fa_enabled boolean DEFAULT false;
