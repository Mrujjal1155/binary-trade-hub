
-- Table to store email verification OTPs
CREATE TABLE public.email_verification_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  email TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.email_verification_otps ENABLE ROW LEVEL SECURITY;

-- Users can only read their own OTPs (for checking status)
CREATE POLICY "Users can view own otps" ON public.email_verification_otps
  FOR SELECT USING (auth.uid() = user_id);

-- Cleanup old OTPs function
CREATE OR REPLACE FUNCTION public.cleanup_expired_otps()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.email_verification_otps WHERE expires_at < now() OR used = true;
$$;
