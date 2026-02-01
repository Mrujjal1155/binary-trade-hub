-- =============================================
-- TOURNAMENT SYSTEM DATABASE SCHEMA
-- =============================================

-- Tournament status enum
CREATE TYPE public.tournament_status AS ENUM ('draft', 'upcoming', 'active', 'finished', 'cancelled');

-- =============================================
-- 1. TOURNAMENTS TABLE - Main tournament info
-- =============================================
CREATE TABLE public.tournaments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  
  -- Entry settings
  entry_fee NUMERIC NOT NULL DEFAULT 0,
  is_free BOOLEAN GENERATED ALWAYS AS (entry_fee = 0) STORED,
  max_participants INTEGER,
  
  -- Prize pool
  prize_pool NUMERIC NOT NULL DEFAULT 0,
  
  -- Timing
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  registration_deadline TIMESTAMP WITH TIME ZONE,
  
  -- Tournament balance
  initial_balance NUMERIC NOT NULL DEFAULT 10000,
  
  -- Trading rules
  allowed_assets TEXT[] DEFAULT ARRAY['BTCUSD', 'ETHUSD', 'EURUSD'],
  fixed_payout_percentage NUMERIC NOT NULL DEFAULT 85,
  min_trades_required INTEGER DEFAULT 0,
  allowed_expiry_times INTEGER[] DEFAULT ARRAY[30, 60, 120, 300],
  
  -- Status and visibility
  status public.tournament_status NOT NULL DEFAULT 'draft',
  is_visible BOOLEAN NOT NULL DEFAULT true,
  show_leaderboard BOOLEAN NOT NULL DEFAULT true,
  hide_usernames BOOLEAN NOT NULL DEFAULT false,
  
  -- Metadata
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- =============================================
-- 2. TOURNAMENT PRIZES TABLE - Prize structure
-- =============================================
CREATE TABLE public.tournament_prizes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  rank_from INTEGER NOT NULL,
  rank_to INTEGER NOT NULL,
  prize_amount NUMERIC NOT NULL,
  prize_type TEXT NOT NULL DEFAULT 'cash', -- 'cash', 'bonus', 'badge'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- =============================================
-- 3. TOURNAMENT PARTICIPANTS TABLE
-- =============================================
CREATE TABLE public.tournament_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Tournament wallet
  tournament_balance NUMERIC NOT NULL DEFAULT 0,
  initial_balance NUMERIC NOT NULL DEFAULT 0,
  
  -- Stats (updated after each trade)
  total_trades INTEGER NOT NULL DEFAULT 0,
  winning_trades INTEGER NOT NULL DEFAULT 0,
  losing_trades INTEGER NOT NULL DEFAULT 0,
  total_profit NUMERIC NOT NULL DEFAULT 0,
  
  -- Ranking
  current_rank INTEGER,
  final_rank INTEGER,
  
  -- Prize
  prize_won NUMERIC DEFAULT 0,
  prize_credited BOOLEAN DEFAULT false,
  prize_credited_at TIMESTAMP WITH TIME ZONE,
  
  -- Status
  is_disqualified BOOLEAN NOT NULL DEFAULT false,
  disqualification_reason TEXT,
  
  -- Timing
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_trade_at TIMESTAMP WITH TIME ZONE,
  
  -- Unique constraint: one entry per user per tournament
  UNIQUE(tournament_id, user_id)
);

-- =============================================
-- 4. TOURNAMENT TRADES TABLE
-- =============================================
CREATE TABLE public.tournament_trades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.tournament_participants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  
  -- Trade details
  market_symbol TEXT NOT NULL,
  direction public.trade_direction NOT NULL,
  amount NUMERIC NOT NULL,
  entry_price NUMERIC NOT NULL,
  exit_price NUMERIC,
  expiry_time INTEGER NOT NULL,
  
  -- Result
  status public.trade_status NOT NULL DEFAULT 'open',
  profit NUMERIC,
  
  -- Timing
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  closed_at TIMESTAMP WITH TIME ZONE
);

-- =============================================
-- 5. INDEXES
-- =============================================
CREATE INDEX idx_tournaments_status ON public.tournaments(status);
CREATE INDEX idx_tournaments_start_time ON public.tournaments(start_time);
CREATE INDEX idx_tournaments_end_time ON public.tournaments(end_time);
CREATE INDEX idx_tournament_participants_tournament ON public.tournament_participants(tournament_id);
CREATE INDEX idx_tournament_participants_user ON public.tournament_participants(user_id);
CREATE INDEX idx_tournament_participants_rank ON public.tournament_participants(tournament_id, total_profit DESC);
CREATE INDEX idx_tournament_trades_tournament ON public.tournament_trades(tournament_id);
CREATE INDEX idx_tournament_trades_participant ON public.tournament_trades(participant_id);
CREATE INDEX idx_tournament_trades_status ON public.tournament_trades(status);

-- =============================================
-- 6. ROW LEVEL SECURITY
-- =============================================

-- Tournaments table
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage tournaments" ON public.tournaments
  FOR ALL USING (is_admin());

CREATE POLICY "Anyone can view visible tournaments" ON public.tournaments
  FOR SELECT USING (is_visible = true AND status != 'draft');

-- Tournament prizes table
ALTER TABLE public.tournament_prizes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage prizes" ON public.tournament_prizes
  FOR ALL USING (is_admin());

CREATE POLICY "Anyone can view prizes" ON public.tournament_prizes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_id AND t.is_visible = true
    )
  );

-- Tournament participants table
ALTER TABLE public.tournament_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage participants" ON public.tournament_participants
  FOR ALL USING (is_admin());

CREATE POLICY "Users can view all participants in tournaments they joined" ON public.tournament_participants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.tournament_participants tp
      WHERE tp.tournament_id = tournament_participants.tournament_id
        AND tp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join tournaments" ON public.tournament_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own participation" ON public.tournament_participants
  FOR UPDATE USING (auth.uid() = user_id);

-- Tournament trades table
ALTER TABLE public.tournament_trades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage tournament trades" ON public.tournament_trades
  FOR ALL USING (is_admin());

CREATE POLICY "Users can view own tournament trades" ON public.tournament_trades
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create tournament trades" ON public.tournament_trades
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tournament trades" ON public.tournament_trades
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================
-- 7. FUNCTIONS
-- =============================================

-- Function to join a tournament
CREATE OR REPLACE FUNCTION public.join_tournament(
  p_tournament_id UUID,
  p_user_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tournament RECORD;
  v_participant_id UUID;
  v_current_balance NUMERIC;
BEGIN
  -- Get tournament details with lock
  SELECT * INTO v_tournament
  FROM tournaments
  WHERE id = p_tournament_id
  FOR UPDATE;
  
  -- Validate tournament exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament not found';
  END IF;
  
  -- Check status
  IF v_tournament.status NOT IN ('upcoming', 'active') THEN
    RAISE EXCEPTION 'Tournament is not open for registration';
  END IF;
  
  -- Check registration deadline
  IF v_tournament.registration_deadline IS NOT NULL 
     AND NOW() > v_tournament.registration_deadline THEN
    RAISE EXCEPTION 'Registration deadline has passed';
  END IF;
  
  -- Check if already started and late join not allowed
  IF v_tournament.status = 'active' THEN
    RAISE EXCEPTION 'Tournament has already started';
  END IF;
  
  -- Check max participants
  IF v_tournament.max_participants IS NOT NULL THEN
    IF (SELECT COUNT(*) FROM tournament_participants WHERE tournament_id = p_tournament_id) 
       >= v_tournament.max_participants THEN
      RAISE EXCEPTION 'Tournament is full';
    END IF;
  END IF;
  
  -- Check if user already joined
  IF EXISTS (
    SELECT 1 FROM tournament_participants 
    WHERE tournament_id = p_tournament_id AND user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'You have already joined this tournament';
  END IF;
  
  -- Handle entry fee
  IF v_tournament.entry_fee > 0 THEN
    SELECT real_balance INTO v_current_balance
    FROM wallets
    WHERE user_id = p_user_id
    FOR UPDATE;
    
    IF v_current_balance IS NULL OR v_current_balance < v_tournament.entry_fee THEN
      RAISE EXCEPTION 'Insufficient balance for entry fee';
    END IF;
    
    -- Deduct entry fee
    UPDATE wallets
    SET real_balance = real_balance - v_tournament.entry_fee,
        updated_at = NOW()
    WHERE user_id = p_user_id;
  END IF;
  
  -- Create participant
  INSERT INTO tournament_participants (
    tournament_id, 
    user_id, 
    tournament_balance, 
    initial_balance
  )
  VALUES (
    p_tournament_id, 
    p_user_id, 
    v_tournament.initial_balance, 
    v_tournament.initial_balance
  )
  RETURNING id INTO v_participant_id;
  
  RETURN v_participant_id;
END;
$$;

-- Function to place tournament trade
CREATE OR REPLACE FUNCTION public.place_tournament_trade(
  p_tournament_id UUID,
  p_user_id UUID,
  p_market_symbol TEXT,
  p_direction trade_direction,
  p_amount NUMERIC,
  p_entry_price NUMERIC,
  p_expiry_time INTEGER
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tournament RECORD;
  v_participant RECORD;
  v_trade_id UUID;
BEGIN
  -- Get tournament
  SELECT * INTO v_tournament
  FROM tournaments
  WHERE id = p_tournament_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament not found';
  END IF;
  
  -- Check tournament is active
  IF v_tournament.status != 'active' THEN
    RAISE EXCEPTION 'Tournament is not active';
  END IF;
  
  -- Check if within tournament time
  IF NOW() < v_tournament.start_time OR NOW() > v_tournament.end_time THEN
    RAISE EXCEPTION 'Tournament is not currently running';
  END IF;
  
  -- Get participant with lock
  SELECT * INTO v_participant
  FROM tournament_participants
  WHERE tournament_id = p_tournament_id AND user_id = p_user_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are not a participant in this tournament';
  END IF;
  
  IF v_participant.is_disqualified THEN
    RAISE EXCEPTION 'You have been disqualified from this tournament';
  END IF;
  
  -- Check balance
  IF v_participant.tournament_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient tournament balance';
  END IF;
  
  -- Validate amount
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid trade amount';
  END IF;
  
  -- Check asset is allowed
  IF NOT (p_market_symbol = ANY(v_tournament.allowed_assets)) THEN
    RAISE EXCEPTION 'This asset is not allowed in this tournament';
  END IF;
  
  -- Check expiry time is allowed
  IF NOT (p_expiry_time = ANY(v_tournament.allowed_expiry_times)) THEN
    RAISE EXCEPTION 'This expiry time is not allowed in this tournament';
  END IF;
  
  -- Deduct from tournament balance
  UPDATE tournament_participants
  SET tournament_balance = tournament_balance - p_amount,
      last_trade_at = NOW()
  WHERE id = v_participant.id;
  
  -- Create trade
  INSERT INTO tournament_trades (
    tournament_id,
    participant_id,
    user_id,
    market_symbol,
    direction,
    amount,
    entry_price,
    expiry_time
  )
  VALUES (
    p_tournament_id,
    v_participant.id,
    p_user_id,
    p_market_symbol,
    p_direction,
    p_amount,
    p_entry_price,
    p_expiry_time
  )
  RETURNING id INTO v_trade_id;
  
  RETURN v_trade_id;
END;
$$;

-- Function to close tournament trade
CREATE OR REPLACE FUNCTION public.close_tournament_trade(
  p_trade_id UUID,
  p_exit_price NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_trade RECORD;
  v_tournament RECORD;
  v_result trade_status;
  v_profit NUMERIC;
BEGIN
  -- Get trade
  SELECT * INTO v_trade
  FROM tournament_trades
  WHERE id = p_trade_id AND status = 'open'
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RETURN; -- Already closed or not found
  END IF;
  
  -- Get tournament for payout percentage
  SELECT * INTO v_tournament
  FROM tournaments
  WHERE id = v_trade.tournament_id;
  
  -- Determine result
  IF v_trade.direction = 'call' THEN
    IF p_exit_price > v_trade.entry_price THEN
      v_result := 'won';
      v_profit := v_trade.amount * (v_tournament.fixed_payout_percentage / 100);
    ELSIF p_exit_price < v_trade.entry_price THEN
      v_result := 'lost';
      v_profit := 0;
    ELSE
      v_result := 'refund';
      v_profit := v_trade.amount;
    END IF;
  ELSE -- put
    IF p_exit_price < v_trade.entry_price THEN
      v_result := 'won';
      v_profit := v_trade.amount * (v_tournament.fixed_payout_percentage / 100);
    ELSIF p_exit_price > v_trade.entry_price THEN
      v_result := 'lost';
      v_profit := 0;
    ELSE
      v_result := 'refund';
      v_profit := v_trade.amount;
    END IF;
  END IF;
  
  -- Update trade
  UPDATE tournament_trades
  SET status = v_result,
      exit_price = p_exit_price,
      profit = v_profit,
      closed_at = NOW()
  WHERE id = p_trade_id;
  
  -- Update participant stats and balance
  UPDATE tournament_participants
  SET 
    tournament_balance = CASE 
      WHEN v_result = 'won' THEN tournament_balance + v_trade.amount + v_profit
      WHEN v_result = 'refund' THEN tournament_balance + v_profit
      ELSE tournament_balance
    END,
    total_trades = total_trades + 1,
    winning_trades = CASE WHEN v_result = 'won' THEN winning_trades + 1 ELSE winning_trades END,
    losing_trades = CASE WHEN v_result = 'lost' THEN losing_trades + 1 ELSE losing_trades END,
    total_profit = CASE 
      WHEN v_result = 'won' THEN total_profit + v_profit
      WHEN v_result = 'lost' THEN total_profit - v_trade.amount
      ELSE total_profit
    END
  WHERE id = v_trade.participant_id;
END;
$$;

-- Function to finalize tournament and distribute prizes
CREATE OR REPLACE FUNCTION public.finalize_tournament(p_tournament_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_participant RECORD;
  v_prize RECORD;
  v_rank INTEGER := 0;
  v_last_profit NUMERIC;
  v_last_win_rate NUMERIC;
BEGIN
  -- Update tournament status
  UPDATE tournaments
  SET status = 'finished', updated_at = NOW()
  WHERE id = p_tournament_id AND status = 'active';
  
  -- Calculate final ranks (by profit, then win rate)
  FOR v_participant IN
    SELECT 
      tp.id,
      tp.user_id,
      tp.total_profit,
      CASE WHEN tp.total_trades > 0 
        THEN (tp.winning_trades::NUMERIC / tp.total_trades * 100) 
        ELSE 0 
      END as win_rate,
      tp.losing_trades
    FROM tournament_participants tp
    WHERE tp.tournament_id = p_tournament_id
      AND tp.is_disqualified = false
    ORDER BY 
      tp.total_profit DESC,
      (tp.winning_trades::NUMERIC / NULLIF(tp.total_trades, 0)) DESC NULLS LAST,
      tp.losing_trades ASC
  LOOP
    v_rank := v_rank + 1;
    
    UPDATE tournament_participants
    SET final_rank = v_rank,
        current_rank = v_rank
    WHERE id = v_participant.id;
  END LOOP;
  
  -- Distribute prizes
  FOR v_participant IN
    SELECT tp.id, tp.user_id, tp.final_rank
    FROM tournament_participants tp
    WHERE tp.tournament_id = p_tournament_id
      AND tp.final_rank IS NOT NULL
      AND tp.is_disqualified = false
  LOOP
    -- Find matching prize
    SELECT * INTO v_prize
    FROM tournament_prizes
    WHERE tournament_id = p_tournament_id
      AND v_participant.final_rank >= rank_from
      AND v_participant.final_rank <= rank_to
    LIMIT 1;
    
    IF FOUND AND v_prize.prize_amount > 0 THEN
      -- Update participant with prize
      UPDATE tournament_participants
      SET prize_won = v_prize.prize_amount,
          prize_credited = true,
          prize_credited_at = NOW()
      WHERE id = v_participant.id;
      
      -- Credit to user's real wallet
      IF v_prize.prize_type = 'cash' THEN
        UPDATE wallets
        SET real_balance = real_balance + v_prize.prize_amount,
            updated_at = NOW()
        WHERE user_id = v_participant.user_id;
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- =============================================
-- 8. TRIGGERS
-- =============================================

-- Auto-update tournaments status
CREATE OR REPLACE FUNCTION public.update_tournament_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_tournaments_updated_at
  BEFORE UPDATE ON public.tournaments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_tournament_status();

-- Enable realtime for leaderboard
ALTER PUBLICATION supabase_realtime ADD TABLE public.tournament_participants;