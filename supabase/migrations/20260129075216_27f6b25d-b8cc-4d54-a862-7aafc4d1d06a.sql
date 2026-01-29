-- Update close_expired_trades function to process trade commission on winning trades
CREATE OR REPLACE FUNCTION public.close_expired_trades()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  trade_record RECORD;
  current_market_price NUMERIC;
  trade_result trade_status;
  trade_profit NUMERIC;
  refund_enabled BOOLEAN;
  refund_percentage NUMERIC;
BEGIN
  -- Get refund settings from platform_settings
  SELECT 
    COALESCE((value->>'refund_enabled')::boolean, true),
    COALESCE((value->>'refund_percentage')::numeric, 100)
  INTO refund_enabled, refund_percentage
  FROM platform_settings
  WHERE key = 'feature_toggles';
  
  -- Default values if no settings found
  IF refund_enabled IS NULL THEN
    refund_enabled := true;
  END IF;
  IF refund_percentage IS NULL THEN
    refund_percentage := 100;
  END IF;

  -- Loop through all expired open trades
  FOR trade_record IN
    SELECT t.*, m.current_price as market_price, m.profit_percentage
    FROM trades t
    JOIN markets m ON t.market_id = m.id
    WHERE t.status = 'open'
      AND t.created_at + (t.expiry_time || ' seconds')::interval <= NOW()
  LOOP
    -- Get the current market price
    current_market_price := trade_record.market_price;
    
    -- Determine trade result based on entry price vs current price
    IF refund_enabled AND trade_record.entry_price = current_market_price THEN
      -- Price equal = REFUND (tie)
      trade_result := 'refund';
      trade_profit := (trade_record.amount * refund_percentage / 100);
    ELSIF trade_record.direction = 'call' THEN
      -- CALL trade: wins if price went UP
      IF current_market_price > trade_record.entry_price THEN
        trade_result := 'won';
        trade_profit := trade_record.amount * (trade_record.profit_percentage / 100);
      ELSE
        trade_result := 'lost';
        trade_profit := 0;
      END IF;
    ELSE
      -- PUT trade: wins if price went DOWN  
      IF current_market_price < trade_record.entry_price THEN
        trade_result := 'won';
        trade_profit := trade_record.amount * (trade_record.profit_percentage / 100);
      ELSE
        trade_result := 'lost';
        trade_profit := 0;
      END IF;
    END IF;
    
    -- Update the trade record
    UPDATE trades
    SET 
      status = trade_result,
      exit_price = current_market_price,
      profit = trade_profit,
      closed_at = NOW()
    WHERE id = trade_record.id;
    
    -- Update user wallet balance
    IF trade_result = 'won' THEN
      -- Return original amount + profit
      IF trade_record.is_demo THEN
        UPDATE wallets
        SET demo_balance = demo_balance + trade_record.amount + trade_profit,
            updated_at = NOW()
        WHERE user_id = trade_record.user_id;
      ELSE
        UPDATE wallets
        SET real_balance = real_balance + trade_record.amount + trade_profit,
            updated_at = NOW()
        WHERE user_id = trade_record.user_id;
        
        -- Process trade commission for REAL money winning trades only
        PERFORM process_trade_commission(trade_record.user_id, trade_profit, trade_record.id);
      END IF;
    ELSIF trade_result = 'refund' THEN
      -- Return refund amount (percentage of original)
      IF trade_record.is_demo THEN
        UPDATE wallets
        SET demo_balance = demo_balance + trade_profit,
            updated_at = NOW()
        WHERE user_id = trade_record.user_id;
      ELSE
        UPDATE wallets
        SET real_balance = real_balance + trade_profit,
            updated_at = NOW()
        WHERE user_id = trade_record.user_id;
      END IF;
    END IF;
    -- For LOST trades, no balance update needed (already deducted at trade placement)
    
  END LOOP;
END;
$function$;

-- Create trigger to process deposit commission when deposit is approved
CREATE OR REPLACE FUNCTION public.process_approved_deposit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Only process when status changes to 'approved' and type is 'deposit'
  IF NEW.status = 'approved' AND OLD.status = 'pending' AND NEW.type = 'deposit' THEN
    -- Process deposit commission
    PERFORM process_deposit_commission(NEW.user_id, NEW.amount, NEW.id);
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger on transactions table
DROP TRIGGER IF EXISTS trigger_process_deposit_commission ON transactions;
CREATE TRIGGER trigger_process_deposit_commission
  AFTER UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION process_approved_deposit();