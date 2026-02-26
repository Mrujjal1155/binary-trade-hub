
-- Remove BTAC/USDT market and all its candles
DELETE FROM candles WHERE symbol ILIKE '%BTAC%';
DELETE FROM markets WHERE symbol = 'BTACUSDT';
