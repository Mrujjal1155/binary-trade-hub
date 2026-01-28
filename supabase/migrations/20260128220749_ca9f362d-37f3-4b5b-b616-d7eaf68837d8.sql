-- Add 'refund' to trade_status enum
ALTER TYPE trade_status ADD VALUE IF NOT EXISTS 'refund';