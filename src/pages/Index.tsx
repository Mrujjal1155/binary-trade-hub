import React from 'react';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import MarketsSection from '@/components/landing/MarketsSection';
import TestimonialsSection from '@/components/landing/TestimonialsSection';
import FAQSection from '@/components/landing/FAQSection';
import CTASection from '@/components/landing/CTASection';
import Footer from '@/components/landing/Footer';

const Index: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div id="home"><HeroSection /></div>
      <div id="about"><FeaturesSection /></div>
      <HowItWorksSection />
      <div id="markets"><MarketsSection /></div>
      <TestimonialsSection />
      <div id="faq"><FAQSection /></div>
      <div id="contact"><CTASection /></div>
      <Footer />
    </div>
  );
};

export default Index;
