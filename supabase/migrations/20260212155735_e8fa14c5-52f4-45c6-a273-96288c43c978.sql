-- Fix: Use pg_net with hardcoded project URL and anon key (both are public/non-secret)
-- The edge function has verify_jwt = false so anon key is sufficient
CREATE OR REPLACE FUNCTION public.send_notification_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_type TEXT;
  v_user_id UUID;
  v_data JSONB;
  v_url TEXT := 'https://xfmywfqghiekgmzihutq.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmbXl3ZnFnaGlla2dtemlodXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjE3MDksImV4cCI6MjA4NTA5NzcwOX0.-D2beEcB8ImvQOWqPDTrVBDLxj4Pul6n67q03fG0_68';
BEGIN
  -- Determine notification type and data
  IF TG_TABLE_NAME = 'profiles' AND TG_OP = 'INSERT' THEN
    v_type := 'registration';
    v_user_id := NEW.id;
    v_data := jsonb_build_object('email', NEW.email, 'name', NEW.full_name);
    
  ELSIF TG_TABLE_NAME = 'transactions' AND TG_OP = 'UPDATE' THEN
    IF OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected') THEN
      v_type := NEW.type || '_' || NEW.status;
      v_user_id := NEW.user_id;
      v_data := jsonb_build_object(
        'amount', NEW.amount,
        'method', COALESCE(NEW.payment_method, 'N/A'),
        'note', COALESCE(NEW.admin_note, '')
      );
    ELSE
      RETURN NEW;
    END IF;

  ELSIF TG_TABLE_NAME = 'kyc_submissions' AND TG_OP = 'UPDATE' THEN
    IF OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected') THEN
      v_type := 'kyc_' || NEW.status;
      v_user_id := NEW.user_id;
      v_data := jsonb_build_object(
        'document_type', NEW.document_type,
        'note', COALESCE(NEW.admin_note, '')
      );
    ELSE
      RETURN NEW;
    END IF;

  ELSE
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Call edge function via pg_net (async, non-blocking)
  BEGIN
    PERFORM net.http_post(
      url := v_url,
      body := jsonb_build_object(
        'type', v_type,
        'user_id', v_user_id::text,
        'data', v_data
      )::jsonb,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || v_anon_key
      )::jsonb
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Failed to send notification email: %', SQLERRM;
  END;

  RETURN NEW;
END;
$function$;