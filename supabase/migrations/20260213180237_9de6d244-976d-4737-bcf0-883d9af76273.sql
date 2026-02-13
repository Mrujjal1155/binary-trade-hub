-- Drop the existing restrictive policy
DROP POLICY "Anyone can view active markets" ON public.markets;

-- Create a new policy that allows viewing all markets (including closed ones)
CREATE POLICY "Anyone can view all markets" ON public.markets FOR SELECT USING (true);