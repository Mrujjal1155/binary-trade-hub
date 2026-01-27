-- Create signals table for trading signals
CREATE TABLE public.signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  asset_symbol TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('call', 'put')),
  confidence INTEGER NOT NULL DEFAULT 75 CHECK (confidence >= 0 AND confidence <= 100),
  expiry_minutes INTEGER NOT NULL DEFAULT 5,
  is_active BOOLEAN DEFAULT true,
  is_pro_only BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS on signals
ALTER TABLE public.signals ENABLE ROW LEVEL SECURITY;

-- Create policies for signals
CREATE POLICY "Anyone can view active signals"
ON public.signals FOR SELECT
USING (is_active = true AND expires_at > now());

CREATE POLICY "Admins can manage signals"
ON public.signals FOR ALL
USING (is_admin());

-- Add feature_toggles to platform_settings if not exists
INSERT INTO public.platform_settings (key, value)
VALUES ('feature_toggles', '{
  "market": true,
  "analytics": true,
  "top": true,
  "signals": true,
  "deposit": true,
  "withdrawal": true,
  "transactions": true,
  "trades": true,
  "bonus_enabled": true,
  "bonus_text": "Get a 70% bonus on your first deposit!",
  "bonus_percentage": 70
}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Add leaderboard_settings to platform_settings
INSERT INTO public.platform_settings (key, value)
VALUES ('leaderboard_settings', '{
  "is_pro_only": false,
  "ranking_period": "weekly",
  "min_trades": 10
}'::jsonb)
ON CONFLICT (key) DO NOTHING;