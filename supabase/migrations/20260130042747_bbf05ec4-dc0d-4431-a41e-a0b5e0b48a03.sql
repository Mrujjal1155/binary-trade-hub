-- Add OTC type to market_type enum
ALTER TYPE public.market_type ADD VALUE IF NOT EXISTS 'otc';