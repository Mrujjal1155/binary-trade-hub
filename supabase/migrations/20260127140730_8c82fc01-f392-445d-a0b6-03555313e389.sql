-- Create enums for type safety
CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TYPE public.transaction_type AS ENUM ('deposit', 'withdrawal');
CREATE TYPE public.transaction_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.trade_status AS ENUM ('open', 'won', 'lost');
CREATE TYPE public.trade_direction AS ENUM ('call', 'put');
CREATE TYPE public.market_type AS ENUM ('forex', 'crypto');
CREATE TYPE public.kyc_status AS ENUM ('none', 'pending', 'verified', 'rejected');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  kyc_status kyc_status DEFAULT 'none',
  is_blocked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Create wallets table
CREATE TABLE public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  real_balance DECIMAL(15,2) DEFAULT 0.00,
  demo_balance DECIMAL(15,2) DEFAULT 10000.00,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create markets table
CREATE TABLE public.markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type market_type NOT NULL,
  current_price DECIMAL(15,6) DEFAULT 0,
  change_24h DECIMAL(5,2) DEFAULT 0,
  profit_percentage DECIMAL(5,2) DEFAULT 85,
  is_active BOOLEAN DEFAULT true,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create transactions table
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type transaction_type NOT NULL,
  amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
  status transaction_status DEFAULT 'pending',
  wallet_address TEXT,
  network TEXT,
  admin_note TEXT,
  processed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- Create trades table
CREATE TABLE public.trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  market_id UUID REFERENCES public.markets(id) NOT NULL,
  market_symbol TEXT NOT NULL,
  amount DECIMAL(15,2) NOT NULL CHECK (amount > 0),
  direction trade_direction NOT NULL,
  entry_price DECIMAL(15,6) NOT NULL,
  exit_price DECIMAL(15,6),
  expiry_time INTEGER NOT NULL,
  status trade_status DEFAULT 'open',
  profit DECIMAL(15,2),
  is_demo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  closed_at TIMESTAMPTZ
);

-- Create platform_settings table
CREATE TABLE public.platform_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Helper function to check admin role (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
$$;

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  
  -- Create wallet with demo balance
  INSERT INTO public.wallets (user_id, demo_balance, real_balance)
  VALUES (NEW.id, 10000.00, 0.00);
  
  -- Assign default user role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update timestamp function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create update triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_markets_updated_at BEFORE UPDATE ON public.markets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.is_admin());

-- RLS Policies for user_roles
CREATE POLICY "Users can view own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.is_admin());

-- RLS Policies for wallets
CREATE POLICY "Users can view own wallet" ON public.wallets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all wallets" ON public.wallets FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update wallets" ON public.wallets FOR UPDATE USING (public.is_admin());

-- RLS Policies for markets
CREATE POLICY "Anyone can view active markets" ON public.markets FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage markets" ON public.markets FOR ALL USING (public.is_admin());

-- RLS Policies for transactions
CREATE POLICY "Users can view own transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create transactions" ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all transactions" ON public.transactions FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update transactions" ON public.transactions FOR UPDATE USING (public.is_admin());

-- RLS Policies for trades
CREATE POLICY "Users can view own trades" ON public.trades FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create trades" ON public.trades FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all trades" ON public.trades FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update trades" ON public.trades FOR UPDATE USING (public.is_admin());

-- RLS Policies for platform_settings
CREATE POLICY "Anyone can view settings" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage settings" ON public.platform_settings FOR ALL USING (public.is_admin());

-- Insert default markets
INSERT INTO public.markets (symbol, name, type, current_price, change_24h, profit_percentage, is_active) VALUES
  ('EUR/USD', 'Euro / US Dollar', 'forex', 1.0876, 0.15, 85, true),
  ('GBP/USD', 'British Pound / US Dollar', 'forex', 1.2654, -0.23, 82, true),
  ('USD/JPY', 'US Dollar / Japanese Yen', 'forex', 149.85, 0.42, 80, true),
  ('AUD/USD', 'Australian Dollar / US Dollar', 'forex', 0.6543, -0.18, 78, true),
  ('USD/CAD', 'US Dollar / Canadian Dollar', 'forex', 1.3621, 0.08, 79, true),
  ('BTC/USDT', 'Bitcoin / Tether', 'crypto', 67432.50, 2.35, 90, true),
  ('ETH/USDT', 'Ethereum / Tether', 'crypto', 3521.80, 1.87, 88, true),
  ('BNB/USDT', 'Binance Coin / Tether', 'crypto', 584.20, -0.95, 85, true),
  ('SOL/USDT', 'Solana / Tether', 'crypto', 178.45, 4.21, 86, true),
  ('XRP/USDT', 'Ripple / Tether', 'crypto', 0.5234, -1.32, 82, true);

-- Insert default platform settings
INSERT INTO public.platform_settings (key, value) VALUES
  ('maintenance_mode', '{"enabled": false}'),
  ('risk_warning', '{"text": "Trading binary options involves substantial risk of loss and is not suitable for all investors. Never trade with money you cannot afford to lose."}'),
  ('minimum_withdrawal', '{"amount": 10}'),
  ('default_demo_balance', '{"amount": 10000}');