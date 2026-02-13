
-- Drop the check constraint that limits commission_type values
ALTER TABLE public.referral_settings DROP CONSTRAINT IF EXISTS referral_settings_commission_type_check;

-- Add updated check constraint that includes copy_trade
ALTER TABLE public.referral_settings ADD CONSTRAINT referral_settings_commission_type_check 
CHECK (commission_type IN ('deposit', 'trade', 'copy_trade'));

-- Insert copy_trade settings
INSERT INTO public.referral_settings (commission_type, is_enabled, levels)
VALUES ('copy_trade', true, '[{"level": 1, "percentage": 5}, {"level": 2, "percentage": 2}, {"level": 3, "percentage": 1}]'::jsonb)
ON CONFLICT DO NOTHING;

-- Add total_copy_trade_commission column to referral_wallets
ALTER TABLE public.referral_wallets 
ADD COLUMN IF NOT EXISTS total_copy_trade_commission NUMERIC DEFAULT 0;

-- Create function to process copy trade commissions
CREATE OR REPLACE FUNCTION public.process_copy_trade_commission(
  p_user_id UUID,
  p_profit_amount NUMERIC,
  p_investment_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings RECORD;
  v_levels JSONB;
  v_level JSONB;
  v_referrer_id UUID;
  v_current_user_id UUID;
  v_commission_amount NUMERIC;
  v_level_num INT;
  v_percentage NUMERIC;
BEGIN
  -- Get copy_trade settings
  SELECT is_enabled, levels INTO v_settings
  FROM referral_settings
  WHERE commission_type = 'copy_trade';

  IF NOT FOUND OR NOT v_settings.is_enabled THEN
    RETURN;
  END IF;

  v_levels := v_settings.levels;
  v_current_user_id := p_user_id;

  FOR v_level IN SELECT * FROM jsonb_array_elements(v_levels)
  LOOP
    v_level_num := (v_level->>'level')::INT;
    v_percentage := (v_level->>'percentage')::NUMERIC;

    SELECT referrer_id INTO v_referrer_id
    FROM referral_relationships
    WHERE referred_id = v_current_user_id AND level = 1
    LIMIT 1;

    IF v_referrer_id IS NULL THEN
      EXIT;
    END IF;

    v_commission_amount := ROUND(p_profit_amount * v_percentage / 100, 2);

    IF v_commission_amount > 0 THEN
      INSERT INTO referral_commissions (
        user_id, from_user_id, commission_type, level,
        reference_amount, commission_percentage, commission_amount,
        reference_id
      ) VALUES (
        v_referrer_id, p_user_id, 'copy_trade', v_level_num,
        p_profit_amount, v_percentage, v_commission_amount,
        p_investment_id
      );

      INSERT INTO referral_wallets (user_id, balance, total_copy_trade_commission)
      VALUES (v_referrer_id, v_commission_amount, v_commission_amount)
      ON CONFLICT (user_id) DO UPDATE SET
        balance = referral_wallets.balance + v_commission_amount,
        total_copy_trade_commission = referral_wallets.total_copy_trade_commission + v_commission_amount,
        updated_at = now();
    END IF;

    v_current_user_id := v_referrer_id;
  END LOOP;
END;
$$;
