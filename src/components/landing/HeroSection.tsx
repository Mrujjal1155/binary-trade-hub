import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, Shield, Zap, Play } from 'lucide-react';
import TradingPreview from './TradingPreview';

const HeroSection: React.FC = () => {
  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background/95" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-success/5 rounded-full blur-3xl" />
      
      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-grid-pattern bg-[length:60px_60px] opacity-[0.02]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="slide-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm text-primary font-medium">Trade in seconds, profit in minutes</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Trade Forex & Crypto with{' '}
              <span className="text-gradient">Binary Options</span>
            </h1>

            <p className="text-lg text-muted-foreground mb-8 max-w-xl">
              Experience lightning-fast trading with up to 90% profit on successful trades. 
              Start with a free demo account and master the markets risk-free.
            </p>

            <div className="flex flex-wrap gap-4 mb-12">
              <Button size="xl" variant="hero" asChild>
                <Link to="/signup">
                  Start Trading
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
              <Button size="xl" variant="heroOutline" asChild>
                <Link to="/demo">
                  <Play className="w-5 h-5 mr-2" />
                  Try Demo
                </Link>
              </Button>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">$2.5B+</p>
                  <p className="text-xs text-muted-foreground">Trading Volume</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">100K+</p>
                  <p className="text-xs text-muted-foreground">Active Traders</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">90%</p>
                  <p className="text-xs text-muted-foreground">Max Profit</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content - Trading Preview */}
          <div className="fade-in hidden lg:block">
            <TradingPreview />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
