-- Add payment_method column to transactions table to track NowPayBD payments
ALTER TABLE public.transactions 
ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'crypto';

-- Add nowpaybd_transaction_id column for tracking NowPayBD payment references
ALTER TABLE public.transactions 
ADD COLUMN IF NOT EXISTS external_transaction_id text;

-- Add unique constraint to prevent duplicate processing
CREATE UNIQUE INDEX IF NOT EXISTS transactions_external_id_unique 
ON public.transactions(external_transaction_id) 
WHERE external_transaction_id IS NOT NULL;

-- Initialize payment gateway settings in platform_settings
INSERT INTO public.platform_settings (key, value)
VALUES (
  'payment_gateway',
  '{
    "nowpaybd_enabled": true,
    "min_deposit": 10,
    "max_deposit": 10000,
    "default_method": "nowpaybd"
  }'::jsonb
)
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = now();