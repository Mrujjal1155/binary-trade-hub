import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export interface BrandingSettings {
  siteName: string;
  siteDescription: string;
  logoUrl: string;
  faviconUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  twitterSite: string;
}

const defaultBranding: BrandingSettings = {
  siteName: 'Binary Trade Hub',
  siteDescription: 'The next generation binary options trading platform for Forex and Cryptocurrency markets.',
  logoUrl: '',
  faviconUrl: '',
  ogTitle: 'Binary Trade Hub - Trade Smarter',
  ogDescription: 'Start trading binary options on Forex and Crypto markets with our advanced platform.',
  ogImage: 'https://lovable.dev/opengraph-image-p98pqg.png',
  twitterCard: 'summary_large_image',
  twitterSite: '@BinaryTradeHub',
};

export const useBranding = () => {
  const { data: branding, isLoading } = useQuery({
    queryKey: ['branding-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'branding')
        .single();

      if (error || !data) {
        return defaultBranding;
      }

      const value = data.value as unknown as Partial<BrandingSettings>;
      return { ...defaultBranding, ...value };
    },
    staleTime: 0, // Always fetch fresh data
    gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes but always revalidate
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  // Apply branding to document
  useEffect(() => {
    if (!branding) return;

    // Update document title
    document.title = branding.siteName || defaultBranding.siteName;

    // Update meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', branding.siteDescription || defaultBranding.siteDescription);
    }

    // Update OG meta tags
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', branding.ogTitle || branding.siteName);
    }

    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogDescription) {
      ogDescription.setAttribute('content', branding.ogDescription || branding.siteDescription);
    }

    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage && branding.ogImage) {
      ogImage.setAttribute('content', branding.ogImage);
    }

    // Update Twitter meta tags
    const twitterCard = document.querySelector('meta[name="twitter:card"]');
    if (twitterCard) {
      twitterCard.setAttribute('content', branding.twitterCard || 'summary_large_image');
    }

    const twitterSite = document.querySelector('meta[name="twitter:site"]');
    if (twitterSite) {
      twitterSite.setAttribute('content', branding.twitterSite || '');
    }

    const twitterImage = document.querySelector('meta[name="twitter:image"]');
    if (twitterImage && branding.ogImage) {
      twitterImage.setAttribute('content', branding.ogImage);
    }

    // Update favicon
    if (branding.faviconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = branding.faviconUrl;
    }
  }, [branding]);

  return {
    branding: branding || defaultBranding,
    isLoading,
  };
};

export default useBranding;
