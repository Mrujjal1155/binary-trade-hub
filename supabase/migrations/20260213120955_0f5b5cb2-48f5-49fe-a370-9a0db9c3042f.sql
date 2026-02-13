
-- Create trigger function to send email when copy_trade commission is credited
CREATE OR REPLACE FUNCTION public.notify_copy_trade_commission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_url TEXT := 'https://xfmywfqghiekgmzihutq.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmbXl3ZnFnaGlla2dtemlodXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjE3MDksImV4cCI6MjA4NTA5NzcwOX0.-D2beEcB8ImvQOWqPDTrVBDLxj4Pul6n67q03fG0_68';
BEGIN
  IF NEW.commission_type = 'copy_trade' THEN
    BEGIN
      PERFORM net.http_post(
        url := v_url,
        body := jsonb_build_object(
          'type', 'copy_trade_commission',
          'user_id', NEW.user_id::text,
          'data', jsonb_build_object(
            'amount', NEW.commission_amount,
            'level', NEW.level,
            'percentage', NEW.commission_percentage,
            'reference_amount', NEW.reference_amount
          )
        )::jsonb,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || v_anon_key
        )::jsonb
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to send copy trade commission email: %', SQLERRM;
    END;
  END IF;
  RETURN NEW;
END;
$function$;

-- Create trigger on referral_commissions table
CREATE TRIGGER on_copy_trade_commission_insert
  AFTER INSERT ON public.referral_commissions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_copy_trade_commission();
