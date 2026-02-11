import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Gift } from 'lucide-react';

const CTASection: React.FC = () => {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-success/10" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="glass-card p-8 md:p-12 text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 mb-6">
            <Gift className="w-4 h-4 text-success" />
            <span className="text-sm text-success font-medium">Free $10,000 Demo Account</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Start Your Trading Journey <span className="text-gradient">Today</span>
          </h2>
          
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of traders who are already profiting from binary options trading. 
            No experience needed - practice with our demo account first.
          </p>

          <div className="flex flex-wrap gap-4 justify-center">
            <Button size="xl" variant="hero" asChild>
              <Link to="/signup">
                Create Free Account
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button size="xl" variant="heroOutline" asChild>
              <Link to="/demo">Try Demo Now</Link>
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            No credit card required • Instant access • 24/7 support
          </p>
        </div>
      </div>
    </section>
  );
};

export default React.memo(CTASection);
