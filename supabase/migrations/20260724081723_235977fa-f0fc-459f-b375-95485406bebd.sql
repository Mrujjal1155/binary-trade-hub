
-- Public read for public buckets
CREATE POLICY "Public read public buckets" ON storage.objects
FOR SELECT TO public
USING (bucket_id IN ('avatars','branding','notification-images','copy-trading-profiles'));

-- Branding: admin-only write
CREATE POLICY "Admins manage branding" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'branding' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'branding' AND public.has_role(auth.uid(), 'admin'));

-- Notification images: admin-only write
CREATE POLICY "Admins manage notification images" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'notification-images' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'notification-images' AND public.has_role(auth.uid(), 'admin'));

-- Copy trading profiles: admin-only write
CREATE POLICY "Admins manage copy trading profiles" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'copy-trading-profiles' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'copy-trading-profiles' AND public.has_role(auth.uid(), 'admin'));

-- Avatars: user can manage their own folder (path starts with their uid) OR any authenticated
CREATE POLICY "Users upload own avatar" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')));

CREATE POLICY "Users update own avatar" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'avatars' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')));

CREATE POLICY "Users delete own avatar" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'avatars' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')));

-- KYC documents: user manages own; admin read
CREATE POLICY "Users manage own kyc" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'kyc-documents' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')))
WITH CHECK (bucket_id = 'kyc-documents' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')));

-- Ticket attachments: authenticated users can upload; own or admin read
CREATE POLICY "Users manage own ticket attachments" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'ticket-attachments' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')))
WITH CHECK (bucket_id = 'ticket-attachments' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin')));
