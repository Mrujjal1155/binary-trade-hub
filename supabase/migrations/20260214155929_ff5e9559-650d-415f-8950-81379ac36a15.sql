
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

  -- Calculate trade profits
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

  -- Calculate position using the same combined leaderboard logic
  -- Count everyone (default entries + real traders) with higher profit
  SELECT COUNT(*) + 1 INTO v_position
  FROM (
    -- Default leaderboard entries
    SELECT le.profit
    FROM leaderboard_entries le
    WHERE le.is_default = true AND le.is_active = true AND le.period = p_period
    
    UNION ALL
    
    -- Real traders (excluding current user)
    SELECT (COALESCE(ts.net_profit, 0) + COALESCE(cs.net_profit, 0))::numeric AS profit
    FROM profiles p
    LEFT JOIN (
      SELECT t.user_id,
        SUM(CASE WHEN t.status = 'won' THEN t.profit WHEN t.status = 'lost' THEN -t.amount ELSE 0 END) as net_profit
      FROM trades t WHERE t.is_demo = false AND t.status IN ('won', 'lost') AND t.created_at >= v_start
      GROUP BY t.user_id
    ) ts ON ts.user_id = p.id
    LEFT JOIN (
      SELECT ci.user_id, SUM(ci.profit) as net_profit
      FROM copy_investments ci WHERE ci.is_demo = false AND ci.status = 'completed' AND ci.completed_at >= v_start
      GROUP BY ci.user_id
    ) cs ON cs.user_id = p.id
    WHERE p.id != p_user_id
      AND (COALESCE(ts.net_profit, 0) > 0 OR COALESCE(cs.net_profit, 0) != 0)
  ) others
  WHERE others.profit > v_profit;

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
