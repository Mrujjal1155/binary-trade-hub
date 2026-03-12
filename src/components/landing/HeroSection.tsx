import React, { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, Zap, Play, AlignHorizontalDistributeCenter } from 'lucide-react';

// Lazy load the heavy animated TradingPreview
const TradingPreview = lazy(() => import('./TradingPreview'));

const TradingPreviewFallback = () => (
  <div className="glass-card p-6 h-[460px] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const HeroSection: React.FC = React.memo(() => {
  return <section className="relative min-h-screen flex items-center pt-16 lg:pt-20 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background/95" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
      <div className="absolute top-1/4 left-1/4 w-64 lg:w-96 h-64 lg:h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-64 lg:w-96 h-64 lg:h-96 bg-success/5 rounded-full blur-3xl" />
      
      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-grid-pattern bg-[length:40px_40px] lg:bg-[length:60px_60px] opacity-[0.02]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Content */}
          <div className="slide-up text-center lg:text-left order-1">
            <div className="inline-flex items-center gap-2 px-3 lg:px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4 lg:mb-6">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-xs lg:text-sm text-primary font-medium">Trade in seconds, profit in minutes</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight mb-4 lg:mb-6">
              Trade Forex & Crypto with{' '}
              <span className="text-gradient">Binary Options</span>
            </h1>

            <p className="text-base lg:text-lg text-muted-foreground mb-6 lg:mb-8 max-w-xl mx-auto lg:mx-0">
              Experience lightning-fast trading with up to 90% profit on successful trades. 
              Start with a free demo account and master the markets risk-free.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 justify-center lg:justify-start mb-8 lg:mb-12">
              <Button size="lg" variant="hero" asChild className="w-full sm:w-auto text-base h-12 lg:h-14">
                <Link to="/signup">
                  Start Trading
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
              <Button size="lg" variant="heroOutline" asChild className="w-full sm:w-auto text-base h-12 lg:h-14">
                <Link to="/demo">
                  <Play className="w-5 h-5 mr-2" />
                  Try Demo
                </Link>
              </Button>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap gap-4 lg:gap-6 justify-center lg:justify-start">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">$2.5B+</p>
                  <p className="text-xs text-muted-foreground">Trading Volume</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <AlignHorizontalDistributeCenter className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">100K+</p>
                  <p className="text-xs text-muted-foreground">Active Traders</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-warning" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">90%</p>
                  <p className="text-xs text-muted-foreground">Max Profit</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content - Trading Preview (lazy loaded) */}
          <div className="fade-in order-2 mt-8 lg:mt-0">
            <div className="max-w-md mx-auto lg:max-w-none">
              <Suspense fallback={<TradingPreviewFallback />}>
                <TradingPreview />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </section>;
});

HeroSection.displayName = 'HeroSection';

export default HeroSection;
