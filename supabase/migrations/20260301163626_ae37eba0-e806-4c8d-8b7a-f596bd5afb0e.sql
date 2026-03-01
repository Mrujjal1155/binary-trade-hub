
-- Signal subscription plans (e.g. 7 days for $5)
CREATE TABLE public.copy_signal_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 7,
  price NUMERIC NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User subscriptions
CREATE TABLE public.copy_signal_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  plan_id UUID NOT NULL REFERENCES public.copy_signal_plans(id) ON DELETE CASCADE,
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Copy signals created by admin
CREATE TABLE public.copy_signals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_id UUID NOT NULL REFERENCES public.copy_trading_plans(id) ON DELETE CASCADE,
  trader_name TEXT NOT NULL,
  signal_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expire_minutes INTEGER NOT NULL DEFAULT 30,
  expected_result TEXT NOT NULL DEFAULT 'win',
  expected_profit_min NUMERIC NOT NULL DEFAULT 1,
  expected_profit_max NUMERIC NOT NULL DEFAULT 5,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS policies
ALTER TABLE public.copy_signal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_signal_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_signals ENABLE ROW LEVEL SECURITY;

-- Signal plans: anyone can read active plans, admin can manage
CREATE POLICY "Anyone can view active signal plans" ON public.copy_signal_plans
  FOR SELECT USING (is_active = true);
CREATE POLICY "Admin can manage signal plans" ON public.copy_signal_plans
  FOR ALL USING (public.is_admin());

-- Subscriptions: users see their own, admin sees all
CREATE POLICY "Users can view own subscriptions" ON public.copy_signal_subscriptions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own subscriptions" ON public.copy_signal_subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin can manage subscriptions" ON public.copy_signal_subscriptions
  FOR ALL USING (public.is_admin());

-- Signals: only subscribed users or admin can view
CREATE POLICY "Admin can manage signals" ON public.copy_signals
  FOR ALL USING (public.is_admin());
CREATE POLICY "Subscribed users can view signals" ON public.copy_signals
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.copy_signal_subscriptions 
      WHERE user_id = auth.uid() 
        AND is_active = true 
        AND expires_at > now()
    )
  );

-- Function to subscribe (deducts from wallet)
CREATE OR REPLACE FUNCTION public.subscribe_copy_signals(p_user_id UUID, p_plan_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_plan RECORD;
  v_balance NUMERIC;
  v_sub_id UUID;
BEGIN
  SELECT * INTO v_plan FROM copy_signal_plans WHERE id = p_plan_id AND is_active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Plan not found'; END IF;

  SELECT real_balance INTO v_balance FROM wallets WHERE user_id = p_user_id FOR UPDATE;
  IF v_balance IS NULL OR v_balance < v_plan.price THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  UPDATE wallets SET real_balance = real_balance - v_plan.price, updated_at = now() WHERE user_id = p_user_id;

  INSERT INTO copy_signal_subscriptions (user_id, plan_id, expires_at)
  VALUES (p_user_id, p_plan_id, now() + (v_plan.duration_days || ' days')::INTERVAL)
  RETURNING id INTO v_sub_id;

  RETURN v_sub_id;
END;
$$;
