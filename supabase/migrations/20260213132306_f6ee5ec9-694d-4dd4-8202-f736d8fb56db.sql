-- Add nickname to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nickname text DEFAULT null;

-- Add avatar_url to leaderboard_entries for admin-uploaded avatars
ALTER TABLE public.leaderboard_entries ADD COLUMN IF NOT EXISTS avatar_url text DEFAULT null;