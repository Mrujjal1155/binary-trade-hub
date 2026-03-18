
CREATE OR REPLACE FUNCTION public.process_deposit_commission(p_user_id uuid, p_deposit_amount numeric, p_transaction_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  settings_record RECORD;
  level_config JSONB;
  current_referrer_id UUID;
  current_level INTEGER := 1;
  commission_pct NUMERIC;
  commission_amt NUMERIC;
  already_paid BOOLEAN;
BEGIN
  -- Get deposit commission settings
  SELECT * INTO settings_record FROM referral_settings WHERE commission_type = 'deposit';
  
  -- Check if deposit commission is enabled
  IF NOT settings_record.is_enabled THEN
    RETURN;
  END IF;
  
  -- Check if deposit commission was already paid for this user (one-time only on first deposit)
  SELECT EXISTS(
    SELECT 1 FROM referral_commissions 
    WHERE from_user_id = p_user_id 
      AND commission_type = 'deposit'
  ) INTO already_paid;
  
  IF already_paid THEN
    RETURN;
  END IF;
  
  -- Get the referrer of this user
  SELECT referrer_id INTO current_referrer_id FROM referral_relationships WHERE referred_id = p_user_id;
  
  -- Process each level
  WHILE current_referrer_id IS NOT NULL LOOP
    -- Get commission percentage for this level
    SELECT elem->>'percentage' INTO commission_pct
    FROM jsonb_array_elements(settings_record.levels) elem
    WHERE (elem->>'level')::int = current_level;
    
    -- If no config for this level, exit
    IF commission_pct IS NULL THEN
      EXIT;
    END IF;
    
    -- Calculate commission
    commission_amt := p_deposit_amount * (commission_pct / 100);
    
    -- Record commission
    INSERT INTO referral_commissions (
      user_id, from_user_id, commission_type, level,
      reference_id, reference_amount, commission_percentage, commission_amount
    ) VALUES (
      current_referrer_id, p_user_id, 'deposit', current_level,
      p_transaction_id, p_deposit_amount, commission_pct, commission_amt
    );
    
    -- Update referral wallet
    INSERT INTO referral_wallets (user_id, balance, total_deposit_commission)
    VALUES (current_referrer_id, commission_amt, commission_amt)
    ON CONFLICT (user_id) DO UPDATE SET
      balance = referral_wallets.balance + commission_amt,
      total_deposit_commission = referral_wallets.total_deposit_commission + commission_amt,
      updated_at = now();
    
    -- Get next level referrer
    current_level := current_level + 1;
    SELECT referrer_id INTO current_referrer_id FROM referral_relationships WHERE referred_id = current_referrer_id;
  END LOOP;
END;
$function$;
