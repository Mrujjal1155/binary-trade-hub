
CREATE TABLE public.cached_news (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cache_key text NOT NULL UNIQUE,
  articles jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '1 hour')
);

CREATE TABLE public.cached_news_articles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  article_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '6 hours')
);

ALTER TABLE public.cached_news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cached_news_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read cached news" ON public.cached_news FOR SELECT USING (true);
CREATE POLICY "No client writes on cached news" ON public.cached_news FOR INSERT WITH CHECK (false);
CREATE POLICY "No client updates on cached news" ON public.cached_news FOR UPDATE USING (false);
CREATE POLICY "No client deletes on cached news" ON public.cached_news FOR DELETE USING (false);

CREATE POLICY "Anyone can read cached articles" ON public.cached_news_articles FOR SELECT USING (true);
CREATE POLICY "No client writes on cached articles" ON public.cached_news_articles FOR INSERT WITH CHECK (false);
CREATE POLICY "No client updates on cached articles" ON public.cached_news_articles FOR UPDATE USING (false);
CREATE POLICY "No client deletes on cached articles" ON public.cached_news_articles FOR DELETE USING (false);
