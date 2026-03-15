
CREATE OR REPLACE FUNCTION public.notify_copy_trade_completed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_plan RECORD;
  v_url TEXT := 'https://xfmywfqghiekgmzihutq.supabase.co/functions/v1/send-notification-email';
  v_anon_key TEXT := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmbXl3ZnFnaGlla2dtemlodXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk1MjE3MDksImV4cCI6MjA4NTA5NzcwOX0.-D2beEcB8ImvQOWqPDTrVBDLxj4Pul6n67q03fG0_68';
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

DROP TRIGGER IF EXISTS trigger_notify_copy_trade_completed ON copy_investments;
CREATE TRIGGER trigger_notify_copy_trade_completed
  AFTER UPDATE ON copy_investments
  FOR EACH ROW
  EXECUTE FUNCTION notify_copy_trade_completed();
