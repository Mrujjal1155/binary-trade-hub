
DROP FUNCTION IF EXISTS public.get_combined_leaderboard(text);

CREATE OR REPLACE FUNCTION public.get_combined_leaderboard(p_period text DEFAULT 'daily')
RETURNS TABLE(
  id uuid,
  username text,
  avatar_initials text,
  avatar_url text,
  country_code text,
  profit numeric,
  trades_count integer,
  win_rate numeric,
  is_default boolean,
  regular_trades integer,
  copy_trades integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  period_start timestamptz;
BEGIN
  period_start := CASE p_period
    WHEN 'daily' THEN date_trunc('day', now())
    WHEN 'weekly' THEN date_trunc('week', now())
    WHEN 'monthly' THEN date_trunc('month', now())
    ELSE '1970-01-01'::timestamptz
  END;

  RETURN QUERY
  SELECT * FROM (
    SELECT 
      le.id,
      le.username,
      le.avatar_initials,
      le.avatar_url,
      le.country_code,
      le.profit,
      le.trades_count::integer,
      le.win_rate,
      true as is_default,
      le.trades_count::integer as regular_trades,
      0::integer as copy_trades
    FROM leaderboard_entries le
    WHERE le.is_default = true 
      AND le.is_active = true
      AND le.period = p_period

    UNION ALL

    SELECT
      p.id,
      COALESCE(p.nickname, p.full_name, split_part(p.email, '@', 1), 'Trader') as username,
      UPPER(LEFT(COALESCE(p.nickname, p.full_name, split_part(p.email, '@', 1), 'XX'), 2)) as avatar_initials,
      p.avatar_url,
      p.country_code,
      (COALESCE(ts.net_profit, 0) + COALESCE(cs.net_profit, 0))::numeric as profit,
      (COALESCE(ts.total_trades, 0) + COALESCE(cs.total_copies, 0))::integer as trades_count,
      CASE 
        WHEN (COALESCE(ts.total_trades, 0) + COALESCE(cs.total_copies, 0)) > 0 
        THEN ROUND(
          (COALESCE(ts.won_trades, 0) + COALESCE(cs.won_copies, 0))::numeric 
          / (COALESCE(ts.total_trades, 0) + COALESCE(cs.total_copies, 0)) * 100, 1)
        ELSE 0 
      END as win_rate,
      false as is_default,
      COALESCE(ts.total_trades, 0)::integer as regular_trades,
      COALESCE(cs.total_copies, 0)::integer as copy_trades
    FROM profiles p
    LEFT JOIN (
      SELECT 
        t.user_id,
        COUNT(*)::integer as total_trades,
        COUNT(*) FILTER (WHERE t.status = 'won')::integer as won_trades,
        SUM(CASE 
          WHEN t.status = 'won' THEN t.profit
          WHEN t.status = 'lost' THEN -t.amount
          ELSE 0
        END) as net_profit
      FROM trades t
      WHERE t.is_demo = false
        AND t.status IN ('won', 'lost')
        AND t.closed_at >= period_start
      GROUP BY t.user_id
    ) ts ON ts.user_id = p.id
    LEFT JOIN (
      SELECT
        ci.user_id,
        COUNT(*)::integer as total_copies,
        COUNT(*) FILTER (WHERE ci.profit > 0)::integer as won_copies,
        SUM(ci.profit) as net_profit
      FROM copy_investments ci
      WHERE ci.is_demo = false
        AND ci.status = 'completed'
        AND ci.completed_at >= period_start
      GROUP BY ci.user_id
    ) cs ON cs.user_id = p.id
    WHERE (COALESCE(ts.total_trades, 0) > 0 OR COALESCE(cs.net_profit, 0) != 0)
  ) combined
  ORDER BY profit DESC
  LIMIT 25;
END;
$$;
