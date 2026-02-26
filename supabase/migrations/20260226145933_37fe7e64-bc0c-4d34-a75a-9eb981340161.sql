
CREATE OR REPLACE FUNCTION public.deduct_trade_balance(
  p_user_id uuid,
  p_amount numeric,
  p_is_demo boolean
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_current_balance numeric;
  v_new_balance numeric;
BEGIN
  -- Lock the wallet row and get current balance atomically
  IF p_is_demo THEN
    SELECT demo_balance INTO v_current_balance
    FROM wallets
    WHERE user_id = p_user_id
    FOR UPDATE;
  ELSE
    SELECT real_balance INTO v_current_balance
    FROM wallets
    WHERE user_id = p_user_id
    FOR UPDATE;
  END IF;

  IF v_current_balance IS NULL THEN
    RAISE EXCEPTION 'Wallet not found';
  END IF;

  IF v_current_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  v_new_balance := v_current_balance - p_amount;

  IF p_is_demo THEN
    UPDATE wallets
    SET demo_balance = v_new_balance, updated_at = now()
    WHERE user_id = p_user_id;
  ELSE
    UPDATE wallets
    SET real_balance = v_new_balance, updated_at = now()
    WHERE user_id = p_user_id;
  END IF;

  RETURN v_new_balance;
END;
$$;
