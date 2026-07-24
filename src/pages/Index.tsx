import React, { lazy, Suspense } from 'react';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import PageSEO from '@/components/PageSEO';
import PageSkeleton from '@/components/PageSkeleton';

// One combined below-the-fold bundle keeps landing scroll smooth — a single Suspense
// boundary avoids the multi-skeleton flash we had before.
const BelowFold = lazy(() => import('@/components/landing/BelowFold'));

const Index: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Trade Forex & Crypto" description="Bitoria Option - The fastest binary options trading platform. Trade Forex & Crypto with up to 90% profit, free $10,000 demo account, copy trading & live tournaments." path="/" breadcrumbs={[{ name: 'Home', path: '/' }]} />
      <Navbar />
      <div id="home"><HeroSection /></div>
      <Suspense fallback={<PageSkeleton variant="section" />}>
        <BelowFold />
      </Suspense>
    </div>
  );
};

export default Index;
