
-- Create copy trading plans table (admin-managed master traders)
CREATE TABLE public.copy_trading_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trader_name TEXT NOT NULL,
  trader_id TEXT NOT NULL UNIQUE,
  profile_image_url TEXT,
  country_code TEXT DEFAULT 'US',
  duration_seconds INTEGER NOT NULL DEFAULT 60,
  min_investment NUMERIC NOT NULL DEFAULT 10,
  max_investment NUMERIC NOT NULL DEFAULT 1000,
  profit_type TEXT NOT NULL DEFAULT 'fixed' CHECK (profit_type IN ('fixed', 'random')),
  fixed_profit_percentage NUMERIC DEFAULT 10,
  random_profit_min NUMERIC DEFAULT 5,
  random_profit_max NUMERIC DEFAULT 20,
  allow_loss BOOLEAN DEFAULT false,
  loss_percentage_max NUMERIC DEFAULT 10,
  risk_level TEXT NOT NULL DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
  is_active BOOLEAN DEFAULT true,
  followers_count INTEGER DEFAULT 0,
  pnl_7d NUMERIC DEFAULT 0,
  roi_percentage NUMERIC DEFAULT 0,
  aum NUMERIC DEFAULT 0,
  mdd_percentage NUMERIC DEFAULT 0,
  sharpe_ratio NUMERIC DEFAULT 0,
  performance_data JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create copy investments table (user investments)
CREATE TABLE public.copy_investments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  plan_id UUID NOT NULL REFERENCES public.copy_trading_plans(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  is_demo BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ends_at TIMESTAMP WITH TIME ZONE NOT NULL,
  profit NUMERIC,
  profit_percentage NUMERIC,
  admin_forced_result TEXT CHECK (admin_forced_result IN ('win', 'loss', NULL)),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.copy_trading_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copy_investments ENABLE ROW LEVEL SECURITY;

-- RLS policies for copy_trading_plans
CREATE POLICY "Admins can manage copy trading plans"
ON public.copy_trading_plans
FOR ALL
USING (is_admin());

CREATE POLICY "Anyone can view active copy trading plans"
ON public.copy_trading_plans
FOR SELECT
USING (is_active = true);

-- RLS policies for copy_investments
CREATE POLICY "Admins can manage all copy investments"
ON public.copy_investments
FOR ALL
USING (is_admin());

CREATE POLICY "Users can view own copy investments"
ON public.copy_investments
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create copy investments"
ON public.copy_investments
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own copy investments"
ON public.copy_investments
FOR UPDATE
USING (auth.uid() = user_id);

-- Create function to process completed copy investments
CREATE OR REPLACE FUNCTION public.process_copy_investment_completion()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  inv_record RECORD;
  plan_record RECORD;
  calculated_profit NUMERIC;
  profit_pct NUMERIC;
BEGIN
  FOR inv_record IN
    SELECT ci.*, ctp.profit_type, ctp.fixed_profit_percentage, 
           ctp.random_profit_min, ctp.random_profit_max,
           ctp.allow_loss, ctp.loss_percentage_max
    FROM copy_investments ci
    JOIN copy_trading_plans ctp ON ci.plan_id = ctp.id
    WHERE ci.status = 'active'
      AND ci.ends_at <= NOW()
  LOOP
    -- Check if admin forced a result
    IF inv_record.admin_forced_result = 'win' THEN
      -- Force win with random profit in positive range
      profit_pct := random() * (inv_record.random_profit_max - inv_record.random_profit_min) + inv_record.random_profit_min;
    ELSIF inv_record.admin_forced_result = 'loss' THEN
      -- Force loss
      profit_pct := -1 * (random() * inv_record.loss_percentage_max);
    ELSE
      -- Calculate based on plan settings
      IF inv_record.profit_type = 'fixed' THEN
        profit_pct := inv_record.fixed_profit_percentage;
      ELSE
        -- Random profit
        profit_pct := random() * (inv_record.random_profit_max - inv_record.random_profit_min) + inv_record.random_profit_min;
      END IF;
      
      -- Check if loss is allowed and apply random chance
      IF inv_record.allow_loss AND random() < 0.3 THEN
        profit_pct := -1 * (random() * inv_record.loss_percentage_max);
      END IF;
    END IF;
    
    calculated_profit := inv_record.amount * (profit_pct / 100);
    
    -- Update investment record
    UPDATE copy_investments
    SET status = 'completed',
        profit = calculated_profit,
        profit_percentage = profit_pct,
        completed_at = NOW()
    WHERE id = inv_record.id;
    
    -- Update user wallet
    IF inv_record.is_demo THEN
      UPDATE wallets
      SET demo_balance = demo_balance + inv_record.amount + calculated_profit,
          updated_at = NOW()
      WHERE user_id = inv_record.user_id;
    ELSE
      UPDATE wallets
      SET real_balance = real_balance + inv_record.amount + calculated_profit,
          updated_at = NOW()
      WHERE user_id = inv_record.user_id;
    END IF;
    
    -- Update followers count
    UPDATE copy_trading_plans
    SET followers_count = followers_count + 1
    WHERE id = inv_record.plan_id;
    
  END LOOP;
END;
$$;

-- Create trigger for updated_at
CREATE TRIGGER update_copy_trading_plans_updated_at
BEFORE UPDATE ON public.copy_trading_plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes
CREATE INDEX idx_copy_investments_user_id ON public.copy_investments(user_id);
CREATE INDEX idx_copy_investments_plan_id ON public.copy_investments(plan_id);
CREATE INDEX idx_copy_investments_status ON public.copy_investments(status);
CREATE INDEX idx_copy_investments_ends_at ON public.copy_investments(ends_at);
