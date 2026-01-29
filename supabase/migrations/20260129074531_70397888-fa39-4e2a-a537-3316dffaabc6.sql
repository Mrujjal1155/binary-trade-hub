-- Create referral_codes table (each user gets a unique referral code)
CREATE TABLE public.referral_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  code VARCHAR(20) NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create referral_relationships table (tracks who referred whom)
CREATE TABLE public.referral_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL,
  referred_id UUID NOT NULL UNIQUE,
  level INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create referral_settings table (admin configurable settings)
CREATE TABLE public.referral_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commission_type VARCHAR(20) NOT NULL CHECK (commission_type IN ('deposit', 'trade')),
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  levels JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(commission_type)
);

-- Create referral_commissions table (commission history)
CREATE TABLE public.referral_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  from_user_id UUID NOT NULL,
  commission_type VARCHAR(20) NOT NULL CHECK (commission_type IN ('deposit', 'trade')),
  level INTEGER NOT NULL,
  reference_id UUID NOT NULL,
  reference_amount NUMERIC NOT NULL,
  commission_percentage NUMERIC NOT NULL,
  commission_amount NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create referral_wallets table (separate wallet for referral earnings)
CREATE TABLE public.referral_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  balance NUMERIC NOT NULL DEFAULT 0,
  total_deposit_commission NUMERIC NOT NULL DEFAULT 0,
  total_trade_commission NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create referral_transfers table (track transfers to main wallet)
CREATE TABLE public.referral_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_transfers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for referral_codes
CREATE POLICY "Users can view own referral code" ON public.referral_codes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own referral code" ON public.referral_codes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anyone can view referral codes for validation" ON public.referral_codes
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage referral codes" ON public.referral_codes
  FOR ALL USING (is_admin());

-- RLS Policies for referral_relationships
CREATE POLICY "Users can view own referral relationships" ON public.referral_relationships
  FOR SELECT USING (auth.uid() = referrer_id OR auth.uid() = referred_id);

CREATE POLICY "Admins can manage referral relationships" ON public.referral_relationships
  FOR ALL USING (is_admin());

CREATE POLICY "System can insert referral relationships" ON public.referral_relationships
  FOR INSERT WITH CHECK (auth.uid() = referred_id);

-- RLS Policies for referral_settings
CREATE POLICY "Anyone can view referral settings" ON public.referral_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage referral settings" ON public.referral_settings
  FOR ALL USING (is_admin());

-- RLS Policies for referral_commissions
CREATE POLICY "Users can view own commissions" ON public.referral_commissions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage commissions" ON public.referral_commissions
  FOR ALL USING (is_admin());

-- RLS Policies for referral_wallets
CREATE POLICY "Users can view own referral wallet" ON public.referral_wallets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own referral wallet" ON public.referral_wallets
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage referral wallets" ON public.referral_wallets
  FOR ALL USING (is_admin());

CREATE POLICY "System can insert referral wallets" ON public.referral_wallets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for referral_transfers
CREATE POLICY "Users can view own transfers" ON public.referral_transfers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create transfers" ON public.referral_transfers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage transfers" ON public.referral_transfers
  FOR ALL USING (is_admin());

-- Insert default referral settings
INSERT INTO public.referral_settings (commission_type, is_enabled, levels) VALUES
  ('deposit', true, '[{"level": 1, "percentage": 2}, {"level": 2, "percentage": 1}, {"level": 3, "percentage": 1}]'::jsonb),
  ('trade', true, '[{"level": 1, "percentage": 5}, {"level": 2, "percentage": 2}, {"level": 3, "percentage": 1}, {"level": 4, "percentage": 1}]'::jsonb);

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Function to create referral code for user
CREATE OR REPLACE FUNCTION public.create_referral_code_for_user(p_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  -- Check if user already has a code
  SELECT EXISTS(SELECT 1 FROM referral_codes WHERE user_id = p_user_id) INTO code_exists;
  IF code_exists THEN
    SELECT code INTO new_code FROM referral_codes WHERE user_id = p_user_id;
    RETURN new_code;
  END IF;
  
  -- Generate unique code
  LOOP
    new_code := generate_referral_code();
    EXIT WHEN NOT EXISTS(SELECT 1 FROM referral_codes WHERE code = new_code);
  END LOOP;
  
  -- Insert code
  INSERT INTO referral_codes (user_id, code) VALUES (p_user_id, new_code);
  
  -- Create referral wallet if not exists
  INSERT INTO referral_wallets (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  
  RETURN new_code;
END;
$$;

-- Function to process deposit commission
CREATE OR REPLACE FUNCTION public.process_deposit_commission(
  p_user_id UUID,
  p_deposit_amount NUMERIC,
  p_transaction_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  settings_record RECORD;
  level_config JSONB;
  current_referrer_id UUID;
  current_level INTEGER := 1;
  commission_pct NUMERIC;
  commission_amt NUMERIC;
BEGIN
  -- Get deposit commission settings
  SELECT * INTO settings_record FROM referral_settings WHERE commission_type = 'deposit';
  
  -- Check if deposit commission is enabled
  IF NOT settings_record.is_enabled THEN
    RETURN;
  END IF;
  
  -- Get the referrer of this user
  SELECT referrer_id INTO current_referrer_id FROM referral_relationships WHERE referred_id = p_user_id;
  
  -- Process each level
  WHILE current_referrer_id IS NOT NULL LOOP
    -- Get commission percentage for this level
    SELECT elem->>'percentage' INTO commission_pct
    FROM jsonb_array_elements(settings_record.levels) elem
    WHERE (elem->>'level')::int = current_level;
    
    -- If no config for this level, exit
    IF commission_pct IS NULL THEN
      EXIT;
    END IF;
    
    -- Calculate commission
    commission_amt := p_deposit_amount * (commission_pct / 100);
    
    -- Record commission
    INSERT INTO referral_commissions (
      user_id, from_user_id, commission_type, level,
      reference_id, reference_amount, commission_percentage, commission_amount
    ) VALUES (
      current_referrer_id, p_user_id, 'deposit', current_level,
      p_transaction_id, p_deposit_amount, commission_pct, commission_amt
    );
    
    -- Update referral wallet
    INSERT INTO referral_wallets (user_id, balance, total_deposit_commission)
    VALUES (current_referrer_id, commission_amt, commission_amt)
    ON CONFLICT (user_id) DO UPDATE SET
      balance = referral_wallets.balance + commission_amt,
      total_deposit_commission = referral_wallets.total_deposit_commission + commission_amt,
      updated_at = now();
    
    -- Get next level referrer
    current_level := current_level + 1;
    SELECT referrer_id INTO current_referrer_id FROM referral_relationships WHERE referred_id = current_referrer_id;
  END LOOP;
END;
$$;

-- Function to process trade commission (only on winning trades)
CREATE OR REPLACE FUNCTION public.process_trade_commission(
  p_user_id UUID,
  p_profit_amount NUMERIC,
  p_trade_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  settings_record RECORD;
  current_referrer_id UUID;
  current_level INTEGER := 1;
  commission_pct NUMERIC;
  commission_amt NUMERIC;
BEGIN
  -- Only process if profit is positive
  IF p_profit_amount <= 0 THEN
    RETURN;
  END IF;
  
  -- Get trade commission settings
  SELECT * INTO settings_record FROM referral_settings WHERE commission_type = 'trade';
  
  -- Check if trade commission is enabled
  IF NOT settings_record.is_enabled THEN
    RETURN;
  END IF;
  
  -- Get the referrer of this user
  SELECT referrer_id INTO current_referrer_id FROM referral_relationships WHERE referred_id = p_user_id;
  
  -- Process each level
  WHILE current_referrer_id IS NOT NULL LOOP
    -- Get commission percentage for this level
    SELECT elem->>'percentage' INTO commission_pct
    FROM jsonb_array_elements(settings_record.levels) elem
    WHERE (elem->>'level')::int = current_level;
    
    -- If no config for this level, exit
    IF commission_pct IS NULL THEN
      EXIT;
    END IF;
    
    -- Calculate commission (on profit only)
    commission_amt := p_profit_amount * (commission_pct / 100);
    
    -- Record commission
    INSERT INTO referral_commissions (
      user_id, from_user_id, commission_type, level,
      reference_id, reference_amount, commission_percentage, commission_amount
    ) VALUES (
      current_referrer_id, p_user_id, 'trade', current_level,
      p_trade_id, p_profit_amount, commission_pct, commission_amt
    );
    
    -- Update referral wallet
    INSERT INTO referral_wallets (user_id, balance, total_trade_commission)
    VALUES (current_referrer_id, commission_amt, commission_amt)
    ON CONFLICT (user_id) DO UPDATE SET
      balance = referral_wallets.balance + commission_amt,
      total_trade_commission = referral_wallets.total_trade_commission + commission_amt,
      updated_at = now();
    
    -- Get next level referrer
    current_level := current_level + 1;
    SELECT referrer_id INTO current_referrer_id FROM referral_relationships WHERE referred_id = current_referrer_id;
  END LOOP;
END;
$$;

-- Function to transfer referral balance to main wallet
CREATE OR REPLACE FUNCTION public.transfer_referral_to_wallet(p_user_id UUID, p_amount NUMERIC)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_balance NUMERIC;
BEGIN
  -- Get current referral balance
  SELECT balance INTO current_balance FROM referral_wallets WHERE user_id = p_user_id;
  
  IF current_balance IS NULL OR current_balance < p_amount THEN
    RETURN FALSE;
  END IF;
  
  -- Deduct from referral wallet
  UPDATE referral_wallets 
  SET balance = balance - p_amount, updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Add to main wallet
  UPDATE wallets 
  SET real_balance = real_balance + p_amount, updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Record transfer
  INSERT INTO referral_transfers (user_id, amount) VALUES (p_user_id, p_amount);
  
  RETURN TRUE;
END;
$$;

-- Create indexes for performance
CREATE INDEX idx_referral_codes_user ON public.referral_codes(user_id);
CREATE INDEX idx_referral_codes_code ON public.referral_codes(code);
CREATE INDEX idx_referral_relationships_referrer ON public.referral_relationships(referrer_id);
CREATE INDEX idx_referral_relationships_referred ON public.referral_relationships(referred_id);
CREATE INDEX idx_referral_commissions_user ON public.referral_commissions(user_id);
CREATE INDEX idx_referral_commissions_created ON public.referral_commissions(created_at DESC);
CREATE INDEX idx_referral_wallets_user ON public.referral_wallets(user_id);