-- Create a function to handle copy investment creation with balance deduction atomically
CREATE OR REPLACE FUNCTION create_copy_investment(
  p_user_id UUID,
  p_plan_id UUID,
  p_amount NUMERIC,
  p_is_demo BOOLEAN,
  p_ends_at TIMESTAMPTZ
) RETURNS UUID AS $$
DECLARE
  v_investment_id UUID;
  v_balance NUMERIC;
  v_balance_field TEXT;
BEGIN
  -- Determine which balance to use
  v_balance_field := CASE WHEN p_is_demo THEN 'demo_balance' ELSE 'real_balance' END;
  
  -- Get current balance and lock the row
  IF p_is_demo THEN
    SELECT demo_balance INTO v_balance FROM wallets WHERE user_id = p_user_id FOR UPDATE;
  ELSE
    SELECT real_balance INTO v_balance FROM wallets WHERE user_id = p_user_id FOR UPDATE;
  END IF;
  
  -- Check sufficient balance
  IF v_balance IS NULL OR v_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;
  
  -- Deduct balance
  IF p_is_demo THEN
    UPDATE wallets SET demo_balance = demo_balance - p_amount, updated_at = now() WHERE user_id = p_user_id;
  ELSE
    UPDATE wallets SET real_balance = real_balance - p_amount, updated_at = now() WHERE user_id = p_user_id;
  END IF;
  
  -- Create investment
  INSERT INTO copy_investments (user_id, plan_id, amount, is_demo, ends_at)
  VALUES (p_user_id, p_plan_id, p_amount, p_is_demo, p_ends_at)
  RETURNING id INTO v_investment_id;
  
  RETURN v_investment_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION create_copy_investment TO authenticated;