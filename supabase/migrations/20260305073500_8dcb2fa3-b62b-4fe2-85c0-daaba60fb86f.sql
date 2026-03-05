
-- Enable pg_cron and pg_net extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a cron job that calls close_expired_trades() every 10 seconds
-- pg_cron minimum is 1 minute, so we use a workaround with pg_sleep offsets
SELECT cron.schedule(
  'close-expired-trades-0s',
  '* * * * *',
  $$SELECT close_expired_trades()$$
);

SELECT cron.schedule(
  'close-expired-trades-10s',
  '* * * * *',
  $$SELECT pg_sleep(10); SELECT close_expired_trades()$$
);

SELECT cron.schedule(
  'close-expired-trades-20s',
  '* * * * *',
  $$SELECT pg_sleep(20); SELECT close_expired_trades()$$
);

SELECT cron.schedule(
  'close-expired-trades-30s',
  '* * * * *',
  $$SELECT pg_sleep(30); SELECT close_expired_trades()$$
);

SELECT cron.schedule(
  'close-expired-trades-40s',
  '* * * * *',
  $$SELECT pg_sleep(40); SELECT close_expired_trades()$$
);

SELECT cron.schedule(
  'close-expired-trades-50s',
  '* * * * *',
  $$SELECT pg_sleep(50); SELECT close_expired_trades()$$
);
