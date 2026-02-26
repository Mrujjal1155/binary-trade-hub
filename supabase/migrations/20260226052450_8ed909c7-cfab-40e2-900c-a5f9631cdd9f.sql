
CREATE OR REPLACE FUNCTION public.increment_wallet_balance(
  p_user_id UUID,
  p_column TEXT,
  p_amount NUMERIC
) RETURNS VOID AS $$
BEGIN
  IF p_column = 'demo_balance' THEN
    UPDATE wallets 
    SET demo_balance = COALESCE(demo_balance, 0) + p_amount,
        updated_at = now()
    WHERE user_id = p_user_id;
  ELSIF p_column = 'real_balance' THEN
    UPDATE wallets 
    SET real_balance = COALESCE(real_balance, 0) + p_amount,
        updated_at = now()
    WHERE user_id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public';
