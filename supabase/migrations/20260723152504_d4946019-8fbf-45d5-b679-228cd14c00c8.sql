DO $$
DECLARE
    tbl record;
BEGIN
    FOR tbl IN
        SELECT c.relname AS table_name
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE c.relkind = 'r' AND n.nspname = 'public'
    LOOP
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl.table_name);
        EXECUTE format('GRANT ALL ON public.%I TO service_role', tbl.table_name);
    END LOOP;
END;
$$;

-- Public-readable tables (anon)
GRANT SELECT ON public.markets TO anon;
GRANT SELECT ON public.platform_settings TO anon;
GRANT SELECT ON public.platform_content TO anon;
GRANT SELECT ON public.notifications TO anon;
GRANT SELECT ON public.testimonials TO anon;
GRANT SELECT ON public.otc_market_config TO anon;
GRANT SELECT ON public.candles TO anon;
GRANT SELECT ON public.leaderboard_entries TO anon;
GRANT SELECT ON public.tournaments TO anon;
GRANT SELECT ON public.tournament_prizes TO anon;
GRANT SELECT ON public.copy_trading_plans TO anon;
GRANT SELECT ON public.copy_signal_plans TO anon;
GRANT SELECT ON public.referral_settings TO anon;

-- Sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- Functions
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, anon, service_role;