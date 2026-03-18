ALTER TABLE public.referral_commissions
DROP CONSTRAINT IF EXISTS referral_commissions_commission_type_check;

ALTER TABLE public.referral_commissions
ADD CONSTRAINT referral_commissions_commission_type_check
CHECK (
  (commission_type)::text = ANY (
    (ARRAY['deposit'::character varying, 'trade'::character varying, 'copy_trade'::character varying])::text[]
  )
);