
-- Add rebuy_count column to tournament_participants
ALTER TABLE public.tournament_participants 
ADD COLUMN IF NOT EXISTS rebuy_count integer NOT NULL DEFAULT 0;

-- Create rebuy_tournament function
CREATE OR REPLACE FUNCTION public.rebuy_tournament(p_tournament_id UUID, p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tournament RECORD;
  v_participant RECORD;
BEGIN
  -- Get tournament
  SELECT * INTO v_tournament
  FROM tournaments
  WHERE id = p_tournament_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament not found';
  END IF;
  
  IF v_tournament.status NOT IN ('upcoming', 'active') THEN
    RAISE EXCEPTION 'Tournament is not active';
  END IF;
  
  -- Get participant
  SELECT * INTO v_participant
  FROM tournament_participants
  WHERE tournament_id = p_tournament_id AND user_id = p_user_id
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'You have not joined this tournament';
  END IF;
  
  -- Check rebuy limit (max 100)
  IF v_participant.rebuy_count >= 100 THEN
    RAISE EXCEPTION 'Maximum re-buy limit (100) reached';
  END IF;
  
  -- Handle entry fee for rebuy
  IF v_tournament.entry_fee > 0 THEN
    DECLARE
      v_current_balance NUMERIC;
    BEGIN
      SELECT real_balance INTO v_current_balance
      FROM wallets
      WHERE user_id = p_user_id
      FOR UPDATE;
      
      IF v_current_balance IS NULL OR v_current_balance < v_tournament.entry_fee THEN
        RAISE EXCEPTION 'Insufficient balance for re-buy fee';
      END IF;
      
      UPDATE wallets
      SET real_balance = real_balance - v_tournament.entry_fee,
          updated_at = NOW()
      WHERE user_id = p_user_id;
    END;
  END IF;
  
  -- Reset participant balance and increment rebuy count
  UPDATE tournament_participants
  SET tournament_balance = v_tournament.initial_balance,
      rebuy_count = rebuy_count + 1,
      total_profit = 0,
      total_trades = 0,
      winning_trades = 0,
      losing_trades = 0
  WHERE id = v_participant.id;
END;
$$;

-- Update join_tournament to allow joining active tournaments
CREATE OR REPLACE FUNCTION public.join_tournament(p_tournament_id UUID, p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament not found';
  END IF;
  
  -- Check status - allow both upcoming and active
  IF v_tournament.status NOT IN ('upcoming', 'active') THEN
    RAISE EXCEPTION 'Tournament is not open for registration';
  END IF;
  
  -- Check registration deadline
  IF v_tournament.registration_deadline IS NOT NULL 
     AND NOW() > v_tournament.registration_deadline THEN
    RAISE EXCEPTION 'Registration deadline has passed';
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
