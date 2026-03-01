
CREATE OR REPLACE FUNCTION public.close_expired_trades()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  trade_record RECORD;
  current_market_price NUMERIC;
  trade_result trade_status;
  trade_profit NUMERIC;
  refund_enabled BOOLEAN;
  refund_percentage NUMERIC;
  v_account_levels JSONB;
  v_user_balance NUMERIC;
  v_bonus_pct NUMERIC;
  v_level JSONB;
  v_profit_percentage NUMERIC;
BEGIN
  -- Get refund settings from platform_settings
  SELECT 
    COALESCE((value->>'refund_enabled')::boolean, true),
    COALESCE((value->>'refund_percentage')::numeric, 100)
  INTO refund_enabled, refund_percentage
  FROM platform_settings
  WHERE key = 'feature_toggles';
  
  IF refund_enabled IS NULL THEN refund_enabled := true; END IF;
  IF refund_percentage IS NULL THEN refund_percentage := 100; END IF;

  -- Get account level settings
  SELECT COALESCE(value->'levels', '[]'::jsonb)
  INTO v_account_levels
  FROM platform_settings
  WHERE key = 'account_levels';

  IF v_account_levels IS NULL THEN v_account_levels := '[]'::jsonb; END IF;

  FOR trade_record IN
    SELECT t.*, m.current_price as market_price, m.profit_percentage
    FROM trades t
    JOIN markets m ON t.market_id = m.id
    WHERE t.status = 'open'
      AND t.created_at + (t.expiry_time || ' seconds')::interval <= NOW()
  LOOP
    current_market_price := trade_record.market_price;
    
    -- Calculate bonus for REAL trades only
    v_bonus_pct := 0;
    IF NOT trade_record.is_demo AND jsonb_array_length(v_account_levels) > 0 THEN
      SELECT COALESCE(real_balance, 0) INTO v_user_balance
      FROM wallets WHERE user_id = trade_record.user_id;
      
      -- Find highest qualifying level
      SELECT COALESCE((elem->>'bonus_percentage')::numeric, 0) INTO v_bonus_pct
      FROM jsonb_array_elements(v_account_levels) elem
      WHERE (elem->>'min_balance')::numeric <= COALESCE(v_user_balance, 0)
      ORDER BY (elem->>'min_balance')::numeric DESC
      LIMIT 1;
      
      IF v_bonus_pct IS NULL THEN v_bonus_pct := 0; END IF;
    END IF;

    v_profit_percentage := trade_record.profit_percentage + v_bonus_pct;
    
    IF refund_enabled AND trade_record.entry_price = current_market_price THEN
      trade_result := 'refund';
      trade_profit := (trade_record.amount * refund_percentage / 100);
    ELSIF trade_record.direction = 'call' THEN
      IF current_market_price > trade_record.entry_price THEN
        trade_result := 'won';
        trade_profit := trade_record.amount * (v_profit_percentage / 100);
      ELSE
        trade_result := 'lost';
        trade_profit := 0;
      END IF;
    ELSE
      IF current_market_price < trade_record.entry_price THEN
        trade_result := 'won';
        trade_profit := trade_record.amount * (v_profit_percentage / 100);
      ELSE
        trade_result := 'lost';
        trade_profit := 0;
      END IF;
    END IF;
    
    UPDATE trades
    SET status = trade_result, exit_price = current_market_price, profit = trade_profit, closed_at = NOW()
    WHERE id = trade_record.id;
    
    IF trade_result = 'won' THEN
      IF trade_record.is_demo THEN
        UPDATE wallets SET demo_balance = demo_balance + trade_record.amount + trade_profit, updated_at = NOW()
        WHERE user_id = trade_record.user_id;
      ELSE
        UPDATE wallets SET real_balance = real_balance + trade_record.amount + trade_profit, updated_at = NOW()
        WHERE user_id = trade_record.user_id;
        PERFORM process_trade_commission(trade_record.user_id, trade_profit, trade_record.id);
      END IF;
    ELSIF trade_result = 'refund' THEN
      IF trade_record.is_demo THEN
        UPDATE wallets SET demo_balance = demo_balance + trade_profit, updated_at = NOW()
        WHERE user_id = trade_record.user_id;
      ELSE
        UPDATE wallets SET real_balance = real_balance + trade_profit, updated_at = NOW()
        WHERE user_id = trade_record.user_id;
      END IF;
    END IF;
  END LOOP;
END;
$function$;
