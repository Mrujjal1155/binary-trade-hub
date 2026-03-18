CREATE OR REPLACE FUNCTION public.process_copy_trade_commission(p_user_id uuid, p_profit_amount numeric, p_investment_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_settings RECORD;
  v_level JSONB;
  v_referrer_id UUID;
  v_current_user_id UUID;
  v_commission_amount NUMERIC;
  v_level_num INT;
  v_percentage NUMERIC;
BEGIN
  -- Only process positive profit
  IF p_profit_amount IS NULL OR p_profit_amount <= 0 THEN
    RETURN;
  END IF;

  -- Get copy_trade settings
  SELECT is_enabled, levels
  INTO v_settings
  FROM referral_settings
  WHERE commission_type = 'copy_trade'
  LIMIT 1;

  IF NOT FOUND OR NOT COALESCE(v_settings.is_enabled, false) THEN
    RETURN;
  END IF;

  v_current_user_id := p_user_id;

  -- Walk referral chain by configured levels
  FOR v_level IN SELECT * FROM jsonb_array_elements(v_settings.levels)
  LOOP
    v_level_num := (v_level->>'level')::INT;
    v_percentage := (v_level->>'percentage')::NUMERIC;

    IF v_level_num IS NULL OR v_percentage IS NULL OR v_percentage <= 0 THEN
      CONTINUE;
    END IF;

    -- Get direct referrer for current user in chain
    SELECT referrer_id INTO v_referrer_id
    FROM referral_relationships
    WHERE referred_id = v_current_user_id
      AND level = 1
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_referrer_id IS NULL THEN
      EXIT;
    END IF;

    -- Keep full precision (do not round to 2 decimals)
    v_commission_amount := p_profit_amount * (v_percentage / 100);

    IF v_commission_amount > 0 THEN
      -- Idempotency guard: avoid duplicate commission for same investment/level/referrer
      IF NOT EXISTS (
        SELECT 1
        FROM referral_commissions rc
        WHERE rc.commission_type = 'copy_trade'
          AND rc.reference_id = p_investment_id
          AND rc.user_id = v_referrer_id
          AND rc.from_user_id = p_user_id
          AND rc.level = v_level_num
      ) THEN
        INSERT INTO referral_commissions (
          user_id,
          from_user_id,
          commission_type,
          level,
          reference_amount,
          commission_percentage,
          commission_amount,
          reference_id
        ) VALUES (
          v_referrer_id,
          p_user_id,
          'copy_trade',
          v_level_num,
          p_profit_amount,
          v_percentage,
          v_commission_amount,
          p_investment_id
        );

        INSERT INTO referral_wallets (user_id, balance, total_copy_trade_commission)
        VALUES (v_referrer_id, v_commission_amount, v_commission_amount)
        ON CONFLICT (user_id) DO UPDATE
        SET balance = referral_wallets.balance + v_commission_amount,
            total_copy_trade_commission = COALESCE(referral_wallets.total_copy_trade_commission, 0) + v_commission_amount,
            updated_at = now();
      END IF;
    END IF;

    -- Move up the chain
    v_current_user_id := v_referrer_id;
  END LOOP;
END;
$function$;