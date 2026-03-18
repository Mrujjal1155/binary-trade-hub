
CREATE OR REPLACE FUNCTION public.process_copy_investment_completion()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    IF inv_record.admin_forced_result = 'win' THEN
      profit_pct := random() * (inv_record.random_profit_max - inv_record.random_profit_min) + inv_record.random_profit_min;
    ELSIF inv_record.admin_forced_result = 'loss' THEN
      profit_pct := -1 * (random() * inv_record.loss_percentage_max);
    ELSE
      IF inv_record.profit_type = 'fixed' THEN
        profit_pct := inv_record.fixed_profit_percentage;
      ELSE
        profit_pct := random() * (inv_record.random_profit_max - inv_record.random_profit_min) + inv_record.random_profit_min;
      END IF;
      
      IF inv_record.allow_loss AND random() < 0.3 THEN
        profit_pct := -1 * (random() * inv_record.loss_percentage_max);
      END IF;
    END IF;
    
    calculated_profit := inv_record.amount * (profit_pct / 100);
    
    UPDATE copy_investments
    SET status = 'completed',
        profit = calculated_profit,
        profit_percentage = profit_pct,
        completed_at = NOW()
    WHERE id = inv_record.id;
    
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
      
      -- Process copy trade referral commission on profit
      IF calculated_profit > 0 THEN
        PERFORM process_copy_trade_commission(inv_record.user_id, calculated_profit, inv_record.id);
      END IF;
    END IF;
    
    UPDATE copy_trading_plans
    SET followers_count = followers_count + 1
    WHERE id = inv_record.plan_id;
    
  END LOOP;
END;
$function$;
