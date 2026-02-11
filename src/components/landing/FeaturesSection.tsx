import React from 'react';
import { Zap, Shield, BarChart3, Wallet, Clock, Globe } from 'lucide-react';

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast Trades',
    description: 'Execute trades in milliseconds with our high-performance trading engine.',
    gradient: 'from-primary/20 to-primary/5',
    iconColor: 'text-primary',
    borderHover: 'hover:border-primary/40',
  },
  {
    icon: Shield,
    title: 'Secure Platform',
    description: 'Your funds and data are protected with enterprise-grade security.',
    gradient: 'from-success/20 to-success/5',
    iconColor: 'text-success',
    borderHover: 'hover:border-success/40',
  },
  {
    icon: BarChart3,
    title: 'Advanced Charts',
    description: 'Professional candlestick charts with technical indicators and drawing tools.',
    gradient: 'from-warning/20 to-warning/5',
    iconColor: 'text-warning',
    borderHover: 'hover:border-warning/40',
  },
  {
    icon: Wallet,
    title: 'Free Demo Account',
    description: 'Practice trading with $10,000 virtual balance — zero risk.',
    gradient: 'from-primary/20 to-primary/5',
    iconColor: 'text-primary',
    borderHover: 'hover:border-primary/40',
  },
  {
    icon: Clock,
    title: 'Flexible Expiries',
    description: 'Choose from 5 seconds to 1 hour — trade your way.',
    gradient: 'from-success/20 to-success/5',
    iconColor: 'text-success',
    borderHover: 'hover:border-success/40',
  },
  {
    icon: Globe,
    title: '24/7 Markets',
    description: 'Trade Forex, Crypto, and OTC markets around the clock.',
    gradient: 'from-warning/20 to-warning/5',
    iconColor: 'text-warning',
    borderHover: 'hover:border-warning/40',
  },
];

const FeaturesSection: React.FC = () => {
  return (
    <section className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background accent */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-success/5 rounded-full blur-[100px]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <span className="text-xs text-primary font-medium uppercase tracking-wider">Platform Features</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-5 tracking-tight">
            Why Traders Choose{' '}
            <span className="text-gradient">Bitoria Option</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Everything you need for professional binary options trading — all in one platform.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
          {features.map((feature, index) => (
            <div 
              key={index}
              className={`glass-card p-7 ${feature.borderHover} transition-all duration-500 group hover:translate-y-[-4px] hover:shadow-xl hover:shadow-primary/5`}
            >
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-500`}>
                <feature.icon className={`w-7 h-7 ${feature.iconColor}`} />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default React.memo(FeaturesSection);
