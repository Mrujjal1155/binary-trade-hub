import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Gift, Shield, Clock, Headphones } from 'lucide-react';

const CTASection: React.FC = () => {
  return (
    <section className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-success/10" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[150px]" />
      <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="relative max-w-4xl mx-auto">
          {/* Glow border effect */}
          <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-primary/50 via-success/30 to-primary/50 opacity-50 blur-sm" />
          
          <div className="relative glass-card p-10 md:p-14 text-center rounded-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 mb-8">
              <Gift className="w-4 h-4 text-success" />
              <span className="text-sm text-success font-semibold">Free $10,000 Demo Account</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-5 tracking-tight">
              Ready to Start{' '}
              <span className="text-gradient">Trading?</span>
            </h2>
            
            <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Join thousands of successful traders worldwide. Create your free account 
              and start trading in under 2 minutes.
            </p>

            <div className="flex flex-wrap gap-4 justify-center mb-10">
              <Button size="xl" variant="hero" asChild className="shadow-lg shadow-primary/25">
                <Link to="/signup">
                  Create Free Account
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
              <Button size="xl" variant="heroOutline" asChild>
                <Link to="/login">Try Demo Now</Link>
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap gap-6 justify-center text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-success" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <span>Instant access</span>
              </div>
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-warning" />
                <span>24/7 support</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default React.memo(CTASection);
