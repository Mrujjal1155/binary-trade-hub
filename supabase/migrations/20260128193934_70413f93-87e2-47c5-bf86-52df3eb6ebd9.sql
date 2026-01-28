-- Fix the close_expired_trades function with proper type casting
CREATE OR REPLACE FUNCTION public.close_expired_trades()
RETURNS void AS $$
DECLARE
  trade_record RECORD;
  profit_result numeric;
  won boolean;
  new_status trade_status;
BEGIN
  -- Find all open trades that have expired
  FOR trade_record IN
    SELECT t.*, m.profit_percentage
    FROM trades t
    JOIN markets m ON t.market_id = m.id
    WHERE t.status = 'open'::trade_status
    AND t.created_at + (t.expiry_time || ' seconds')::interval < now()
  LOOP
    -- Randomly determine if trade won (55% win rate for simulation)
    won := random() > 0.45;
    
    -- Set the status using proper enum type
    IF won THEN
      new_status := 'won'::trade_status;
      profit_result := trade_record.amount * (trade_record.profit_percentage / 100);
    ELSE
      new_status := 'lost'::trade_status;
      profit_result := 0;
    END IF;
    
    -- Update the trade
    UPDATE trades
    SET 
      status = new_status,
      exit_price = trade_record.entry_price * (1 + (random() - 0.5) * 0.01),
      profit = profit_result,
      closed_at = now()
    WHERE id = trade_record.id;
    
    -- Update wallet balance if won
    IF won THEN
      IF trade_record.is_demo THEN
        UPDATE wallets 
        SET demo_balance = demo_balance + trade_record.amount + profit_result,
            updated_at = now()
        WHERE user_id = trade_record.user_id;
      ELSE
        UPDATE wallets 
        SET real_balance = real_balance + trade_record.amount + profit_result,
            updated_at = now()
        WHERE user_id = trade_record.user_id;
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;