import React from 'react';

/**
 * Safely loads Vercel Analytics & Speed Insights only in production on Vercel.
 * Prevents "Component is not a function" errors in non-Vercel environments.
 */
const VercelTools: React.FC = () => {
  const [SpeedInsights, setSpeedInsights] = React.useState<React.ComponentType | null>(null);
  const [Analytics, setAnalytics] = React.useState<React.ComponentType | null>(null);

  React.useEffect(() => {
    // Only load on vercel.app or custom production domains
    const hostname = window.location.hostname;
    const isVercel = hostname.includes('vercel.app') || hostname.includes('bitoria') || hostname.includes('binarytrade');
    
    if (!isVercel) return;

    import('@vercel/speed-insights/react')
      .then((mod) => {
        if (typeof mod.SpeedInsights === 'function') {
          setSpeedInsights(() => mod.SpeedInsights);
        }
      })
      .catch(() => {});

    import('@vercel/analytics/react')
      .then((mod) => {
        if (typeof mod.Analytics === 'function') {
          setAnalytics(() => mod.Analytics);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {SpeedInsights && <SpeedInsights />}
      {Analytics && <Analytics />}
    </>
  );
};

export default VercelTools;
