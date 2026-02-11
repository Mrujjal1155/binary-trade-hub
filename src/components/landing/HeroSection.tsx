import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, TrendingUp, Zap, Play, AlignHorizontalDistributeCenter, Star } from 'lucide-react';
import TradingPreview from './TradingPreview';

const HeroSection: React.FC = () => {
  return (
    <section className="relative min-h-screen flex items-center pt-16 lg:pt-20 overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background/95" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/15 via-transparent to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-success/10 via-transparent to-transparent" />
      
      {/* Floating Orbs */}
      <div className="absolute top-1/4 left-[10%] w-72 lg:w-[500px] h-72 lg:h-[500px] bg-primary/8 rounded-full blur-[100px] animate-pulse" />
      <div className="absolute bottom-1/4 right-[10%] w-64 lg:w-[400px] h-64 lg:h-[400px] bg-success/8 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/3 rounded-full blur-[120px]" />
      
      {/* Grid Pattern */}
      <div className="absolute inset-0 bg-grid-pattern bg-[length:40px_40px] lg:bg-[length:60px_60px] opacity-[0.03]" />

      {/* Animated Lines */}
      <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-transparent via-primary/20 to-transparent" />
      <div className="absolute top-0 right-1/3 w-px h-full bg-gradient-to-b from-transparent via-success/10 to-transparent" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          {/* Left Content */}
          <div className="slide-up text-center lg:text-left order-1">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6 backdrop-blur-sm">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span className="text-xs lg:text-sm text-primary font-medium">Live Trading • 24/7 Markets Open</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-[1.1] mb-6 tracking-tight">
              Trade Smarter.{' '}
              <br className="hidden sm:block" />
              <span className="text-gradient">Profit Faster.</span>
            </h1>

            <p className="text-base lg:text-xl text-muted-foreground mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              The professional binary options platform for Forex & Crypto. 
              Up to <span className="text-foreground font-semibold">90% profit</span> per trade with lightning-fast execution.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 justify-center lg:justify-start mb-10">
              <Button size="lg" variant="hero" asChild className="w-full sm:w-auto text-base h-13 lg:h-14 px-8 shadow-lg shadow-primary/25">
                <Link to="/signup">
                  Start Trading Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
              <Button size="lg" variant="heroOutline" asChild className="w-full sm:w-auto text-base h-13 lg:h-14 px-8">
                <Link to="/login">
                  <Play className="w-4 h-4 mr-2" />
                  Try Demo Account
                </Link>
              </Button>
            </div>

            {/* Stats Row */}
            <div className="flex flex-wrap gap-6 lg:gap-8 justify-center lg:justify-start">
              <div className="flex items-center gap-3 group">
                <div className="w-11 h-11 rounded-xl bg-success/10 border border-success/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <TrendingUp className="w-5 h-5 text-success" />
                </div>
                <div className="text-left">
                  <p className="text-base font-bold text-foreground">$2.5B+</p>
                  <p className="text-xs text-muted-foreground">Trading Volume</p>
                </div>
              </div>
              <div className="flex items-center gap-3 group">
                <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <AlignHorizontalDistributeCenter className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-base font-bold text-foreground">100K+</p>
                  <p className="text-xs text-muted-foreground">Active Traders</p>
                </div>
              </div>
              <div className="flex items-center gap-3 group">
                <div className="w-11 h-11 rounded-xl bg-warning/10 border border-warning/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Star className="w-5 h-5 text-warning" />
                </div>
                <div className="text-left">
                  <p className="text-base font-bold text-foreground">4.8/5</p>
                  <p className="text-xs text-muted-foreground">User Rating</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content - Trading Preview */}
          <div className="fade-in order-2 mt-8 lg:mt-0">
            <div className="max-w-md mx-auto lg:max-w-none relative">
              {/* Glow behind card */}
              <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-primary/5 to-success/20 rounded-3xl blur-2xl opacity-60" />
              <div className="relative">
                <TradingPreview />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
