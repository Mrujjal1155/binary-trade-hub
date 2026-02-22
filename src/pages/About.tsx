import React from 'react';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { Shield, Users, TrendingUp, Globe, Award, Zap } from 'lucide-react';

const About: React.FC = () => {
  return (
    <>
      <PageSEO
        title="About Us"
        description="Learn about Bitoria Option - a leading binary options trading platform offering Forex & Crypto trading with advanced tools, real-time charts, and up to 90% profit returns."
        path="/about"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        {/* Hero */}
        <section className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            About Bitoria Option
          </h1>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Bitoria Option is a next-generation binary options trading platform designed to empower traders worldwide 
            with cutting-edge technology, transparent pricing, and an intuitive user experience.
          </p>
        </section>

        {/* Mission */}
        <section className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-4">Our Mission</h2>
              <p className="text-muted-foreground mb-4">
                We believe that financial markets should be accessible to everyone, regardless of experience level or capital size. 
                Our mission is to democratize trading by providing a platform that combines simplicity with powerful professional tools.
              </p>
              <p className="text-muted-foreground">
                Since our inception, we have served over 100,000 traders across the globe, processing millions of trades 
                with industry-leading execution speeds and reliability.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 rounded-xl bg-card border border-border text-center">
                <p className="text-3xl font-bold text-primary">100K+</p>
                <p className="text-sm text-muted-foreground mt-1">Active Traders</p>
              </div>
              <div className="p-6 rounded-xl bg-card border border-border text-center">
                <p className="text-3xl font-bold text-primary">50+</p>
                <p className="text-sm text-muted-foreground mt-1">Trading Assets</p>
              </div>
              <div className="p-6 rounded-xl bg-card border border-border text-center">
                <p className="text-3xl font-bold text-primary">90%</p>
                <p className="text-sm text-muted-foreground mt-1">Max Profit</p>
              </div>
              <div className="p-6 rounded-xl bg-card border border-border text-center">
                <p className="text-3xl font-bold text-primary">24/7</p>
                <p className="text-sm text-muted-foreground mt-1">Support</p>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="bg-secondary/30 py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-12">Why Choose Us</h2>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                { icon: Shield, title: 'Security First', desc: 'Your funds and personal data are protected with bank-grade encryption and multi-layer security protocols.' },
                { icon: Zap, title: 'Lightning Fast', desc: 'Execute trades in milliseconds with our high-performance trading engine and real-time market data.' },
                { icon: TrendingUp, title: 'Advanced Charts', desc: 'Professional candlestick charts with technical indicators, drawing tools, and customizable timeframes.' },
                { icon: Users, title: 'Copy Trading', desc: 'Follow and automatically copy successful traders. Learn from the best while earning returns.' },
                { icon: Globe, title: 'Global Access', desc: 'Trade anytime, anywhere. Our platform supports Forex pairs, cryptocurrencies, and OTC markets.' },
                { icon: Award, title: 'Tournaments', desc: 'Compete in live trading tournaments with real prize pools and climb the global leaderboard.' },
              ].map((item) => (
                <div key={item.title} className="p-6 rounded-xl bg-card border border-border">
                  <item.icon className="w-10 h-10 text-primary mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 py-16 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Ready to Start Trading?</h2>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of traders who trust Bitoria Option for their daily trading. 
            Start with a free $10,000 demo account — no deposit required.
          </p>
          <a href="/signup" className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-8 py-3 font-semibold hover:bg-primary/90 transition-colors">
            Create Free Account
          </a>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default About;
