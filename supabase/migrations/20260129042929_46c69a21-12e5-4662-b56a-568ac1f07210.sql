-- Create storage bucket for notification images
INSERT INTO storage.buckets (id, name, public)
VALUES ('notification-images', 'notification-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated admins to upload images
CREATE POLICY "Admins can upload notification images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'notification-images' 
  AND public.is_admin()
);

-- Allow admins to update their uploads
CREATE POLICY "Admins can update notification images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'notification-images' 
  AND public.is_admin()
);

-- Allow admins to delete images
CREATE POLICY "Admins can delete notification images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'notification-images' 
  AND public.is_admin()
);

-- Allow public read access for notification images
CREATE POLICY "Public can view notification images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'notification-images');