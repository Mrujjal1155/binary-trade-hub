import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface NewsArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  date: string;
}

export const useMarketNews = () => {
  return useQuery({
    queryKey: ['market-news'],
    queryFn: async (): Promise<NewsArticle[]> => {
      const { data, error } = await supabase.functions.invoke('fetch-market-news', {
        body: { category: 'all' },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to fetch news');

      return data.articles;
    },
    staleTime: 5 * 60 * 1000, // 5 min cache
    refetchInterval: 10 * 60 * 1000, // refresh every 10 min
  });
};

export const useNewsArticle = (slug: string, title: string, category: string) => {
  return useQuery({
    queryKey: ['news-article', slug],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('fetch-news-article', {
        body: { title, category },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to fetch article');

      return data.article;
    },
    enabled: !!title && !!slug,
    staleTime: 30 * 60 * 1000, // 30 min cache
  });
};
