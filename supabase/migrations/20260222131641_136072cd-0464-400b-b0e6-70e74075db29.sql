
-- Create table for OTC engine uptime history
CREATE TABLE public.otc_engine_uptime (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  is_online boolean NOT NULL,
  response_time integer NOT NULL,
  server_time bigint,
  checked_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.otc_engine_uptime ENABLE ROW LEVEL SECURITY;

-- Only admins can read
CREATE POLICY "Admins can view uptime history"
  ON public.otc_engine_uptime FOR SELECT
  USING (is_admin());

-- No direct client inserts (edge function will insert via service role)
CREATE POLICY "No client inserts"
  ON public.otc_engine_uptime FOR INSERT
  WITH CHECK (false);

-- Index for time-based queries
CREATE INDEX idx_otc_uptime_checked_at ON public.otc_engine_uptime (checked_at DESC);

-- Auto-cleanup: keep only 7 days of data
CREATE OR REPLACE FUNCTION public.cleanup_old_uptime_records()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.otc_engine_uptime WHERE checked_at < now() - INTERVAL '7 days';
END;
$$;
