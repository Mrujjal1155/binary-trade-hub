-- Fix overly permissive INSERT policy on rate_limit_logs
-- Drop the current permissive policy and replace with service-role only
DROP POLICY IF EXISTS "Service role can insert rate limit logs" ON public.rate_limit_logs;

-- Service role bypasses RLS anyway, so we just block all client inserts
CREATE POLICY "No client inserts on rate limit logs"
  ON public.rate_limit_logs
  FOR INSERT
  WITH CHECK (false);