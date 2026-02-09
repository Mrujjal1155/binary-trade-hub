-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can view active copy trading plans" ON public.copy_trading_plans;

-- Create new policy - only authenticated users can view active plans
CREATE POLICY "Authenticated users can view active copy trading plans"
ON public.copy_trading_plans
FOR SELECT
TO authenticated
USING (is_active = true);