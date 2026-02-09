-- Create rate limit counters table for persistent tracking
CREATE TABLE IF NOT EXISTS public.rate_limit_counters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  request_count INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create index for fast lookups
CREATE INDEX idx_rate_limit_counters_key ON public.rate_limit_counters(key);
CREATE INDEX idx_rate_limit_counters_window_start ON public.rate_limit_counters(window_start);

-- Enable RLS
ALTER TABLE public.rate_limit_counters ENABLE ROW LEVEL SECURITY;

-- Only service role can access (edge functions use service role)
CREATE POLICY "Service role only" ON public.rate_limit_counters
  FOR ALL USING (false);

-- Atomic rate limit check function
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key TEXT,
  p_window_ms INTEGER,
  p_max_requests INTEGER
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_window_start TIMESTAMPTZ;
  v_count INTEGER;
  v_reset_at BIGINT;
  v_remaining INTEGER;
  v_allowed BOOLEAN;
  v_retry_after INTEGER;
BEGIN
  -- Calculate window start time
  v_window_start := v_now - (p_window_ms || ' milliseconds')::INTERVAL;
  
  -- Try to get existing counter
  SELECT request_count, window_start INTO v_count, v_window_start
  FROM rate_limit_counters
  WHERE key = p_key
  FOR UPDATE;
  
  IF NOT FOUND THEN
    -- First request, create new counter
    INSERT INTO rate_limit_counters (key, request_count, window_start)
    VALUES (p_key, 1, v_now)
    ON CONFLICT (key) DO UPDATE
    SET request_count = 1, window_start = v_now, updated_at = v_now;
    
    v_reset_at := EXTRACT(EPOCH FROM (v_now + (p_window_ms || ' milliseconds')::INTERVAL)) * 1000;
    
    RETURN json_build_object(
      'allowed', true,
      'remaining', p_max_requests - 1,
      'reset_at', v_reset_at,
      'retry_after', NULL
    );
  END IF;
  
  -- Check if window has expired
  IF v_window_start < (v_now - (p_window_ms || ' milliseconds')::INTERVAL) THEN
    -- Reset counter for new window
    UPDATE rate_limit_counters
    SET request_count = 1, window_start = v_now, updated_at = v_now
    WHERE key = p_key;
    
    v_reset_at := EXTRACT(EPOCH FROM (v_now + (p_window_ms || ' milliseconds')::INTERVAL)) * 1000;
    
    RETURN json_build_object(
      'allowed', true,
      'remaining', p_max_requests - 1,
      'reset_at', v_reset_at,
      'retry_after', NULL
    );
  END IF;
  
  -- Within current window
  v_reset_at := EXTRACT(EPOCH FROM (v_window_start + (p_window_ms || ' milliseconds')::INTERVAL)) * 1000;
  
  IF v_count >= p_max_requests THEN
    -- Rate limited
    v_retry_after := CEIL(EXTRACT(EPOCH FROM ((v_window_start + (p_window_ms || ' milliseconds')::INTERVAL) - v_now)));
    
    RETURN json_build_object(
      'allowed', false,
      'remaining', 0,
      'reset_at', v_reset_at,
      'retry_after', v_retry_after
    );
  END IF;
  
  -- Increment counter
  UPDATE rate_limit_counters
  SET request_count = request_count + 1, updated_at = v_now
  WHERE key = p_key;
  
  v_remaining := p_max_requests - v_count - 1;
  
  RETURN json_build_object(
    'allowed', true,
    'remaining', v_remaining,
    'reset_at', v_reset_at,
    'retry_after', NULL
  );
END;
$$;

-- Cleanup function for old counters
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limit_counters()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.rate_limit_counters 
  WHERE updated_at < now() - INTERVAL '1 hour';
END;
$$;