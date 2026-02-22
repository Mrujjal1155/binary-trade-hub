-- Allow anonymous users to read public platform settings (branding, etc.)
CREATE POLICY "Public settings visible to anonymous users"
ON public.platform_settings
FOR SELECT
TO anon
USING (is_public = true);