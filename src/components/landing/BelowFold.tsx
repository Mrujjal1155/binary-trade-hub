import React from 'react';
import FeaturesSection from '@/components/landing/FeaturesSection';
import HowItWorksSection from '@/components/landing/HowItWorksSection';
import MarketsSection from '@/components/landing/MarketsSection';
import TestimonialsSection from '@/components/landing/TestimonialsSection';
import FAQSection from '@/components/landing/FAQSection';
import CTASection from '@/components/landing/CTASection';
import Footer from '@/components/landing/Footer';

// content-visibility: auto lets the browser skip rendering off-screen sections
// until they scroll into view — huge win for landing paint / FPS.
const cvStyle: React.CSSProperties = {
  contentVisibility: 'auto',
  containIntrinsicSize: '800px',
};

const BelowFold: React.FC = () => (
  <>
    <div id="about" style={cvStyle}><FeaturesSection /></div>
    <div style={cvStyle}><HowItWorksSection /></div>
    <div id="markets" style={cvStyle}><MarketsSection /></div>
    <div style={cvStyle}><TestimonialsSection /></div>
    <div id="faq" style={cvStyle}><FAQSection /></div>
    <div id="contact" style={cvStyle}><CTASection /></div>
    <div style={cvStyle}><Footer /></div>
  </>
);

export default BelowFold;
