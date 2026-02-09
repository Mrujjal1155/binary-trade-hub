-- Fix search_path for cleanup function
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limit_counters()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.rate_limit_counters 
  WHERE updated_at < now() - INTERVAL '1 hour';
END;
$$;