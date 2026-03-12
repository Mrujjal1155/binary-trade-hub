import React, { lazy, Suspense } from 'react';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import PageSEO from '@/components/PageSEO';

// Lazy load below-the-fold sections individually
const FeaturesSection = lazy(() => import('@/components/landing/FeaturesSection'));
const HowItWorksSection = lazy(() => import('@/components/landing/HowItWorksSection'));
const MarketsSection = lazy(() => import('@/components/landing/MarketsSection'));
const TestimonialsSection = lazy(() => import('@/components/landing/TestimonialsSection'));
const FAQSection = lazy(() => import('@/components/landing/FAQSection'));
const CTASection = lazy(() => import('@/components/landing/CTASection'));
const Footer = lazy(() => import('@/components/landing/Footer'));

const SectionFallback = () => (
  <div className="py-24 flex items-center justify-center">
    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const Index: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <PageSEO title="Trade Forex & Crypto" description="Bitoria Option - The fastest binary options trading platform. Trade Forex & Crypto with up to 90% profit, free $10,000 demo account, copy trading & live tournaments." path="/" breadcrumbs={[{ name: 'Home', path: '/' }]} />
      <Navbar />
      <div id="home"><HeroSection /></div>
      
      {/* Each section gets its own Suspense boundary for progressive loading */}
      <Suspense fallback={<SectionFallback />}>
        <div id="about"><FeaturesSection /></div>
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <HowItWorksSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <div id="markets"><MarketsSection /></div>
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <TestimonialsSection />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <div id="faq"><FAQSection /></div>
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <div id="contact"><CTASection /></div>
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <Footer />
      </Suspense>
    </div>
  );
};

export default Index;
