-- Update close_expired_trades function to handle refund when entry === exit
CREATE OR REPLACE FUNCTION public.close_expired_trades()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  trade_record RECORD;
  profit_result numeric;
  new_status trade_status;
  final_exit_price numeric;
BEGIN
  -- Find all open trades that have expired
  FOR trade_record IN
    SELECT t.*, m.profit_percentage, m.current_price
    FROM trades t
    JOIN markets m ON t.market_id = m.id
    WHERE t.status = 'open'::trade_status
    AND t.created_at + (t.expiry_time || ' seconds')::interval < now()
  LOOP
    -- Get exit price (current market price with small variation)
    final_exit_price := trade_record.current_price;
    
    -- Check if entry price equals exit price (refund case)
    IF trade_record.entry_price = final_exit_price THEN
      new_status := 'refund'::trade_status;
      profit_result := 0;
      
      -- Refund the original amount to wallet
      IF trade_record.is_demo THEN
        UPDATE wallets 
        SET demo_balance = demo_balance + trade_record.amount,
            updated_at = now()
        WHERE user_id = trade_record.user_id;
      ELSE
        UPDATE wallets 
        SET real_balance = real_balance + trade_record.amount,
            updated_at = now()
        WHERE user_id = trade_record.user_id;
      END IF;
    ELSE
      -- Determine win/loss based on direction and price movement
      IF (trade_record.direction = 'call' AND final_exit_price > trade_record.entry_price) OR
         (trade_record.direction = 'put' AND final_exit_price < trade_record.entry_price) THEN
        new_status := 'won'::trade_status;
        profit_result := trade_record.amount * (trade_record.profit_percentage / 100);
        
        -- Add winnings to wallet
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
      ELSE
        new_status := 'lost'::trade_status;
        profit_result := 0;
        -- No wallet update needed for loss (amount already deducted)
      END IF;
    END IF;
    
    -- Update the trade
    UPDATE trades
    SET 
      status = new_status,
      exit_price = final_exit_price,
      profit = profit_result,
      closed_at = now()
    WHERE id = trade_record.id;
  END LOOP;
END;
$function$;