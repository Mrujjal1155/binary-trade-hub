
-- Create the new function
CREATE OR REPLACE FUNCTION public.notify_referral_commission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_url TEXT := 'https://xfmywfqghiekgmzihutq.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmbXl3ZnFnaGlla2dtemlodXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjE3MDksImV4cCI6MjA4NTA5NzcwOX0.-D2beEcB8ImvQOWqPDTrVBDLxj4Pul6n67q03fG0_68';
  v_email_type TEXT;
BEGIN
  IF NEW.commission_type = 'deposit' THEN
    v_email_type := 'deposit_commission';
  ELSIF NEW.commission_type = 'trade' THEN
    v_email_type := 'trade_commission';
  ELSIF NEW.commission_type = 'copy_trade' THEN
    v_email_type := 'copy_trade_commission';
  ELSE
    RETURN NEW;
  END IF;

  BEGIN
    PERFORM net.http_post(
      url := v_url,
      body := jsonb_build_object(
        'type', v_email_type,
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
    RAISE WARNING 'Failed to send referral commission email: %', SQLERRM;
  END;

  RETURN NEW;
END;
$function$;

-- Drop old trigger and function, create new trigger
DROP TRIGGER IF EXISTS on_copy_trade_commission_insert ON public.referral_commissions;
DROP FUNCTION IF EXISTS public.notify_copy_trade_commission() CASCADE;

DROP TRIGGER IF EXISTS on_referral_commission ON public.referral_commissions;
CREATE TRIGGER on_referral_commission
  AFTER INSERT ON public.referral_commissions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_referral_commission();
