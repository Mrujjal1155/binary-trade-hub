import React from 'react';
import { UserPlus, Wallet, TrendingUp, BadgeDollarSign } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Create Account',
    description: 'Sign up in seconds with just your email. No complex verification required to start.',
  },
  {
    icon: Wallet,
    step: '02',
    title: 'Fund Your Wallet',
    description: 'Deposit funds using your preferred payment method. Start with as little as $10.',
  },
  {
    icon: TrendingUp,
    step: '03',
    title: 'Place Your Trade',
    description: 'Choose an asset, predict if the price will go UP or DOWN, and set your trade amount.',
  },
  {
    icon: BadgeDollarSign,
    step: '04',
    title: 'Collect Profits',
    description: 'Win up to 95% profit on successful trades. Withdraw your earnings anytime.',
  },
];

const HowItWorksSection: React.FC = () => {
  return (
    <section className="py-24 relative bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            How It <span className="text-gradient">Works</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start trading in just 4 simple steps. No experience required.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {steps.map((item, index) => (
            <div
              key={index}
              className="relative group"
            >
              {/* Connector line for desktop */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-[2px] bg-gradient-to-r from-primary/50 to-transparent" />
              )}
              
              <div className="glass-card p-6 h-full hover:border-primary/30 transition-all duration-300 relative z-10">
                {/* Step number badge */}
                <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                  {item.step}
                </div>
                
                {/* Icon */}
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <item.icon className="w-7 h-7 text-primary" />
                </div>
                
                {/* Content */}
                <h3 className="text-xl font-semibold mb-2 text-foreground">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">
            Ready to start your trading journey?
          </p>
          <a
            href="/signup"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-all duration-300 hover:shadow-lg hover:shadow-primary/25"
          >
            Get Started Now
          </a>
        </div>
      </div>
    </section>
  );
};

export default React.memo(HowItWorksSection);
