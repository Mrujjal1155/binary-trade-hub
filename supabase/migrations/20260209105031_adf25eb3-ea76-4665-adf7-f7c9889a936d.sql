-- Create table to log rate-limited requests
CREATE TABLE public.rate_limit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  ip_address TEXT,
  endpoint TEXT NOT NULL,
  request_count INTEGER NOT NULL,
  limit_threshold INTEGER NOT NULL,
  window_seconds INTEGER NOT NULL,
  blocked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  user_agent TEXT,
  metadata JSONB
);

-- Create index for efficient querying
CREATE INDEX idx_rate_limit_logs_blocked_at ON public.rate_limit_logs(blocked_at DESC);
CREATE INDEX idx_rate_limit_logs_endpoint ON public.rate_limit_logs(endpoint);
CREATE INDEX idx_rate_limit_logs_user_id ON public.rate_limit_logs(user_id);

-- Enable RLS
ALTER TABLE public.rate_limit_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view rate limit logs
CREATE POLICY "Admins can view rate limit logs"
  ON public.rate_limit_logs
  FOR SELECT
  USING (public.is_admin());

-- Edge functions can insert logs (using service role)
CREATE POLICY "Service role can insert rate limit logs"
  ON public.rate_limit_logs
  FOR INSERT
  WITH CHECK (true);

-- Enable realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.rate_limit_logs;

-- Auto-delete old logs (older than 7 days) - optional cleanup function
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limit_logs()
RETURNS void AS $$
BEGIN
  DELETE FROM public.rate_limit_logs WHERE blocked_at < now() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;