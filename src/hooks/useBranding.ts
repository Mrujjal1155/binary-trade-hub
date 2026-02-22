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
  siteName: 'Bitoria Option',
  siteDescription: 'The next generation binary options trading platform for Forex and Cryptocurrency markets.',
  logoUrl: '',
  faviconUrl: '',
  ogTitle: 'Bitoria Option - Trade Smarter',
  ogDescription: 'Start trading binary options on Forex and Crypto markets with our advanced platform.',
  ogImage: 'https://bitoria.net/og-image.png',
  twitterCard: 'summary_large_image',
  twitterSite: '@BitoriaOption',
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
    staleTime: 1000 * 60 * 10, // 10 minutes - branding rarely changes
    gcTime: 1000 * 60 * 30, // Keep in cache for 30 minutes
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  // Apply branding to document
  useEffect(() => {
    if (!branding) return;

    // Note: document.title is managed by PageSEO (react-helmet-async) per page
    // Only set as fallback if no PageSEO is rendered on the current page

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
      // Remove all existing favicon links to prevent browser caching old one
      const existingLinks = document.querySelectorAll("link[rel='icon'], link[rel='shortcut icon']");
      existingLinks.forEach(el => el.remove());
      
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = branding.faviconUrl.endsWith('.ico') ? 'image/x-icon' : 'image/png';
      link.href = branding.faviconUrl + '?v=' + Date.now(); // cache bust
      document.head.appendChild(link);
    }
  }, [branding]);

  return {
    branding: branding || defaultBranding,
    isLoading,
  };
};

export default useBranding;
