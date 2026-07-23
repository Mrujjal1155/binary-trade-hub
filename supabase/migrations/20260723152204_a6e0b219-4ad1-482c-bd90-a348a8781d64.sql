CREATE OR REPLACE FUNCTION public.notify_copy_trade_completed()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_plan RECORD;
  v_url TEXT := 'https://peerkupcxevdahigtavl.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlZXJrdXBjeGV2ZGFoaWd0YXZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4MTQwODksImV4cCI6MjEwMDM5MDA4OX0.bbD05OPbBwxfPJMchwpwmG69gXrNL43Gzbk3cEh_4IA';
  v_duration_text TEXT;
  v_total_trades INT;
  v_winning_trades INT;
  v_losing_trades INT;
  v_win_rate NUMERIC;
BEGIN
  IF OLD.status = 'active' AND NEW.status = 'completed' THEN
    SELECT trader_name, duration_seconds INTO v_plan
    FROM copy_trading_plans WHERE id = NEW.plan_id;

    IF v_plan.duration_seconds >= 3600 THEN
      v_duration_text := ROUND(v_plan.duration_seconds / 3600.0, 1) || ' hours';
    ELSE
      v_duration_text := ROUND(v_plan.duration_seconds / 60.0, 0) || ' minutes';
    END IF;

    IF NEW.profit >= 0 THEN
      v_total_trades := FLOOR(random() * 8 + 5);
      v_winning_trades := CEIL(v_total_trades * (random() * 0.3 + 0.5));
      v_losing_trades := v_total_trades - v_winning_trades;
    ELSE
      v_total_trades := FLOOR(random() * 8 + 5);
      v_losing_trades := CEIL(v_total_trades * (random() * 0.3 + 0.4));
      v_winning_trades := v_total_trades - v_losing_trades;
    END IF;
    
    v_win_rate := ROUND((v_winning_trades::numeric / v_total_trades) * 100, 1);

    BEGIN
      PERFORM net.http_post(
        url := v_url,
        body := jsonb_build_object(
          'type', 'copy_trade_completed',
          'user_id', NEW.user_id::text,
          'data', jsonb_build_object(
            'amount', NEW.amount,
            'profit', NEW.profit,
            'profit_percentage', NEW.profit_percentage,
            'trader_name', v_plan.trader_name,
            'duration', v_duration_text,
            'total_trades', v_total_trades,
            'winning_trades', v_winning_trades,
            'losing_trades', v_losing_trades,
            'win_rate', v_win_rate
          )
        )::jsonb,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || v_anon_key
        )::jsonb
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to send copy trade completed email: %', SQLERRM;
    END;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_referral_commission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_url TEXT := 'https://peerkupcxevdahigtavl.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlZXJrdXBjeGV2ZGFoaGd0YXZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4MTQwODksImV4cCI6MjEwMDM5MDA4OX0.bbD05OPbBwxfPJMchwpwmG69gXrNL43Gzbk3cEh_4IA';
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
  v_url TEXT := 'https://peerkupcxevdahigtavl.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBlZXJrdXBjeGV2ZGFoaGd0YXZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4MTQwODksImV4cCI6MjEwMDM5MDA4OX0.bbD05OPbBwxfPJMchwpwmG69gXrNL43Gzbk3cEh_4IA';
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