import React from 'react';
import { Helmet } from 'react-helmet-async';

interface BreadcrumbItem {
  name: string;
  path: string;
}

interface PageSEOProps {
  title: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
  breadcrumbs?: BreadcrumbItem[];
}

const BASE_URL = 'https://bitoria.net';
const DEFAULT_DESCRIPTION = 'Bitoria Option - The fastest binary options trading platform. Trade Forex & Crypto with up to 90% profit.';

const PageSEO: React.FC<PageSEOProps> = ({ title, description, path, noIndex, breadcrumbs }) => {
  const fullTitle = `${title} | Bitoria Option`;
  const desc = description || DEFAULT_DESCRIPTION;
  const url = path ? `${BASE_URL}${path}` : undefined;

  const breadcrumbSchema = breadcrumbs && breadcrumbs.length > 0 ? JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": `${BASE_URL}${item.path}`
    }))
  }) : null;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {url && <link rel="canonical" href={url} />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      {url && <meta property="og:url" content={url} />}
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      {breadcrumbSchema && (
        <script type="application/ld+json">{breadcrumbSchema}</script>
      )}
    </Helmet>
  );
};

export default React.memo(PageSEO);
