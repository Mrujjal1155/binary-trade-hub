
-- Create per-symbol OTC market configuration table
CREATE TABLE public.otc_market_config (
  symbol TEXT PRIMARY KEY,
  mode TEXT NOT NULL DEFAULT 'RANGE' CHECK (mode IN ('RANGE', 'TREND_UP', 'TREND_DOWN', 'VOLATILE', 'SQUEEZE')),
  base_volatility_percent NUMERIC NOT NULL DEFAULT 0.15,
  trend_strength_percent NUMERIC NOT NULL DEFAULT 0.0,
  bias_percent NUMERIC NOT NULL DEFAULT 0.0,
  spike_probability_percent NUMERIC NOT NULL DEFAULT 5.0,
  spike_strength_percent NUMERIC NOT NULL DEFAULT 0.3,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.otc_market_config ENABLE ROW LEVEL SECURITY;

-- Admins can manage
CREATE POLICY "Admins can manage otc market config"
  ON public.otc_market_config FOR ALL
  USING (is_admin());

-- Public read for edge functions (service role bypasses RLS anyway)
CREATE POLICY "Public can read otc market config"
  ON public.otc_market_config FOR SELECT
  USING (true);

-- Enable realtime for instant config updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.otc_market_config;
