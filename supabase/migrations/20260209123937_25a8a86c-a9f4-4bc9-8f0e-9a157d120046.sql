-- Fix the only function missing search_path
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limit_logs()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.rate_limit_logs WHERE blocked_at < now() - INTERVAL '7 days';
END;
$function$;