CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_referral_code TEXT;
  v_referrer_id UUID;
BEGIN
  -- Create profile with country_code
  INSERT INTO public.profiles (id, email, full_name, country_code)
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'country_code'
  );
  
  -- Create wallet with demo balance
  INSERT INTO public.wallets (user_id, demo_balance, real_balance)
  VALUES (NEW.id, 10000.00, 0.00);
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  -- Process referral code if provided
  v_referral_code := NEW.raw_user_meta_data->>'referral_code';
  IF v_referral_code IS NOT NULL AND v_referral_code != '' THEN
    SELECT user_id INTO v_referrer_id
    FROM public.referral_codes
    WHERE code = UPPER(v_referral_code);
    
    IF v_referrer_id IS NOT NULL AND v_referrer_id != NEW.id THEN
      INSERT INTO public.referral_relationships (referrer_id, referred_id, level)
      VALUES (v_referrer_id, NEW.id, 1)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;