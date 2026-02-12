
-- Update the send_notification_email function to handle kyc_submissions table
CREATE OR REPLACE FUNCTION public.send_notification_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_supabase_url TEXT;
  v_service_key TEXT;
  v_type TEXT;
  v_user_id UUID;
  v_data JSONB;
BEGIN
  v_supabase_url := current_setting('app.settings.supabase_url', true);
  v_service_key := current_setting('app.settings.service_role_key', true);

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

  -- Call edge function via pg_net
  PERFORM extensions.http_post(
    url := v_supabase_url || '/functions/v1/send-notification-email',
    body := jsonb_build_object(
      'type', v_type,
      'user_id', v_user_id::text,
      'data', v_data
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_service_key
    )
  );

  RETURN NEW;
END;
$$;
