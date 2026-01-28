-- Create a function to close expired trades
CREATE OR REPLACE FUNCTION public.close_expired_trades()
RETURNS void AS $$
DECLARE
  trade_record RECORD;
  profit_result numeric;
  won boolean;
  market_profit_pct numeric;
BEGIN
  -- Find all open trades that have expired
  FOR trade_record IN
    SELECT t.*, m.profit_percentage
    FROM trades t
    JOIN markets m ON t.market_id = m.id
    WHERE t.status = 'open'
    AND t.created_at + (t.expiry_time || ' seconds')::interval < now()
  LOOP
    -- Randomly determine if trade won (45% win rate for demo simulation)
    won := random() > 0.45;
    
    -- Calculate profit
    IF won THEN
      profit_result := trade_record.amount * (trade_record.profit_percentage / 100);
    ELSE
      profit_result := 0;
    END IF;
    
    -- Update the trade
    UPDATE trades
    SET 
      status = CASE WHEN won THEN 'won' ELSE 'lost' END,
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

-- Allow users to update their own trades (for frontend trade closing)
CREATE POLICY "Users can update own trades"
ON trades FOR UPDATE
USING (auth.uid() = user_id);

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.close_expired_trades() TO authenticated;