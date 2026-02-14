
CREATE OR REPLACE FUNCTION public.get_my_leaderboard_position(p_user_id UUID, p_period TEXT DEFAULT 'daily')
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
  v_profit NUMERIC := 0;
  v_won_profit NUMERIC := 0;
  v_lost_amount NUMERIC := 0;
  v_copy_profit NUMERIC := 0;
  v_trades INT := 0;
  v_won INT := 0;
  v_total INT := 0;
  v_copy_trades INT := 0;
  v_win_rate NUMERIC := 0;
  v_position INT;
  v_start TIMESTAMPTZ;
BEGIN
  -- Determine period start
  IF p_period = 'daily' THEN
    v_start := date_trunc('day', now());
  ELSIF p_period = 'weekly' THEN
    v_start := date_trunc('week', now());
  ELSIF p_period = 'monthly' THEN
    v_start := date_trunc('month', now());
  ELSE
    v_start := '1970-01-01'::timestamptz;
  END IF;

  -- Calculate trade profits (won profits - lost amounts)
  SELECT
    COALESCE(SUM(CASE WHEN status = 'won' THEN profit ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN status = 'lost' THEN amount ELSE 0 END), 0),
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'won')
  INTO v_won_profit, v_lost_amount, v_total, v_won
  FROM trades
  WHERE user_id = p_user_id
    AND is_demo = false
    AND status IN ('won', 'lost')
    AND created_at >= v_start;

  -- Calculate copy trading profits
  SELECT
    COALESCE(SUM(CASE WHEN profit > 0 THEN profit ELSE -amount END), 0),
    COUNT(*)
  INTO v_copy_profit, v_copy_trades
  FROM copy_investments
  WHERE user_id = p_user_id
    AND is_demo = false
    AND status = 'completed'
    AND completed_at >= v_start;

  v_profit := v_won_profit - v_lost_amount + v_copy_profit;
  v_trades := v_total + v_copy_trades;

  IF v_total > 0 THEN
    v_win_rate := ROUND((v_won::numeric / v_total::numeric) * 100, 1);
  END IF;

  -- Calculate position by counting users with higher profit
  SELECT COUNT(*) + 1 INTO v_position
  FROM (
    SELECT t.user_id, 
      COALESCE(SUM(CASE WHEN t.status = 'won' THEN t.profit ELSE 0 END), 0) -
      COALESCE(SUM(CASE WHEN t.status = 'lost' THEN t.amount ELSE 0 END), 0) AS trade_profit
    FROM trades t
    WHERE t.is_demo = false AND t.status IN ('won','lost') AND t.created_at >= v_start
    GROUP BY t.user_id
  ) others
  WHERE others.trade_profit > v_profit AND others.user_id != p_user_id;

  result := json_build_object(
    'profit', v_profit,
    'trades', v_trades,
    'win_rate', v_win_rate,
    'position', v_position,
    'copy_trades', v_copy_trades,
    'regular_trades', v_total
  );

  RETURN result;
END;
$$;
