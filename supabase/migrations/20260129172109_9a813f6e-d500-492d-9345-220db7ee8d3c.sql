-- Create storage bucket for copy trading profile images
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('copy-trading-profiles', 'copy-trading-profiles', true, 2097152)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access
CREATE POLICY "Public can view copy trading profile images"
ON storage.objects FOR SELECT
USING (bucket_id = 'copy-trading-profiles');

-- Allow admins to upload/update/delete profile images
CREATE POLICY "Admins can upload copy trading profile images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'copy-trading-profiles' 
  AND public.is_admin()
);

CREATE POLICY "Admins can update copy trading profile images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'copy-trading-profiles' 
  AND public.is_admin()
);

CREATE POLICY "Admins can delete copy trading profile images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'copy-trading-profiles' 
  AND public.is_admin()
);