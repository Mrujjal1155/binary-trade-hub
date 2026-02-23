
-- Create candles table for server-authoritative candle data
CREATE TABLE public.candles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol text NOT NULL,
  timeframe text NOT NULL,
  market_type text NOT NULL DEFAULT 'REAL',
  t bigint NOT NULL,
  o text NOT NULL,
  h text NOT NULL,
  l text NOT NULL,
  c text NOT NULL,
  v text NOT NULL DEFAULT '0',
  closed boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'binance',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT candles_unique_key UNIQUE (symbol, timeframe, t)
);

-- Create indexes for fast lookups
CREATE INDEX idx_candles_symbol_timeframe_t ON public.candles (symbol, timeframe, t DESC);
CREATE INDEX idx_candles_market_type ON public.candles (market_type);
CREATE INDEX idx_candles_closed ON public.candles (closed) WHERE closed = false;

-- Enable RLS
ALTER TABLE public.candles ENABLE ROW LEVEL SECURITY;

-- Everyone can read candles (public market data)
CREATE POLICY "Anyone can view candles"
ON public.candles
FOR SELECT
USING (true);

-- Only service role / edge functions can write
CREATE POLICY "No client inserts on candles"
ON public.candles
FOR INSERT
WITH CHECK (false);

CREATE POLICY "No client updates on candles"
ON public.candles
FOR UPDATE
USING (false);

CREATE POLICY "No client deletes on candles"
ON public.candles
FOR DELETE
USING (false);

-- Enable realtime for live candle broadcasts
ALTER PUBLICATION supabase_realtime ADD TABLE public.candles;

-- Auto-cleanup old candles (keep last 7 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_candles()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.candles 
  WHERE created_at < now() - INTERVAL '7 days';
END;
$$;
