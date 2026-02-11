import React from 'react';
import { UserPlus, Wallet, TrendingUp, BadgeDollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Create Account',
    description: 'Sign up in seconds with just your email. No complex verification needed.',
  },
  {
    icon: Wallet,
    step: '02',
    title: 'Fund Your Wallet',
    description: 'Deposit using your preferred payment method. Start with as little as $10.',
  },
  {
    icon: TrendingUp,
    step: '03',
    title: 'Place Your Trade',
    description: 'Choose an asset, predict UP or DOWN direction, set your trade amount.',
  },
  {
    icon: BadgeDollarSign,
    step: '04',
    title: 'Collect Profits',
    description: 'Win up to 95% profit on successful trades. Withdraw earnings anytime.',
  },
];

const HowItWorksSection: React.FC = () => {
  return (
    <section className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-secondary/20" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 mb-6">
            <span className="text-xs text-success font-medium uppercase tracking-wider">Getting Started</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-5 tracking-tight">
            Start Trading in{' '}
            <span className="text-gradient">4 Easy Steps</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            From signup to your first trade in under 2 minutes. No experience required.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5">
          {steps.map((item, index) => (
            <div key={index} className="relative group">
              {/* Connector line for desktop */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-14 left-[60%] w-[80%] h-[2px] bg-gradient-to-r from-primary/40 to-transparent z-0" />
              )}
              
              <div className="glass-card p-7 h-full hover:border-primary/30 transition-all duration-500 relative z-10 hover:translate-y-[-4px] hover:shadow-xl hover:shadow-primary/5">
                {/* Step number */}
                <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground font-bold text-sm shadow-lg shadow-primary/30">
                  {item.step}
                </div>
                
                {/* Icon */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500">
                  <item.icon className="w-8 h-8 text-primary" />
                </div>
                
                <h3 className="text-xl font-bold mb-3 text-foreground">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-14">
          <Button size="lg" variant="hero" asChild className="h-13 px-8 shadow-lg shadow-primary/25">
            <Link to="/signup">
              Get Started Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default React.memo(HowItWorksSection);
