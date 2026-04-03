
UPDATE copy_trading_plans SET 
  random_profit_min = ROUND((random() * 4 + 0.5)::numeric, 2),
  random_profit_max = ROUND((random() * 15 + 5)::numeric, 2),
  fixed_profit_percentage = ROUND((random() * 10 + 1)::numeric, 2)
WHERE random_profit_min = 0.10 AND random_profit_max = 0.30;

-- Ensure max > min
UPDATE copy_trading_plans SET random_profit_max = random_profit_min + ROUND((random() * 10 + 2)::numeric, 2)
WHERE random_profit_max <= random_profit_min;
