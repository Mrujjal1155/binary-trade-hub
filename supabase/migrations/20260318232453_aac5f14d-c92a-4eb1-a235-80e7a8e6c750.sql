CREATE OR REPLACE FUNCTION public.get_my_referral_commissions(p_user_id uuid, p_limit int DEFAULT 50)
RETURNS TABLE(
  id uuid,
  from_user_id uuid,
  commission_type varchar,
  level int,
  reference_amount numeric,
  commission_percentage numeric,
  commission_amount numeric,
  created_at timestamptz,
  from_user_name text,
  from_user_email text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT
    rc.id,
    rc.from_user_id,
    rc.commission_type,
    rc.level,
    rc.reference_amount,
    rc.commission_percentage,
    rc.commission_amount,
    rc.created_at,
    COALESCE(p.full_name, p.nickname, 'Unknown') AS from_user_name,
    COALESCE(p.email, '') AS from_user_email
  FROM referral_commissions rc
  LEFT JOIN profiles p ON p.id = rc.from_user_id
  WHERE rc.user_id = p_user_id
  ORDER BY rc.created_at DESC
  LIMIT p_limit;
END;
$$;