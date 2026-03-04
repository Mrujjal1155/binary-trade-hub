
CREATE OR REPLACE FUNCTION public.cleanup_old_candles()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.candles 
  WHERE created_at < now() - INTERVAL '3 days';
END;
$function$;
