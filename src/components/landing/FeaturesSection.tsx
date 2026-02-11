import React from 'react';
import { Zap, Shield, BarChart3, Wallet, Clock, Globe } from 'lucide-react';

const features = [
  {
    icon: Zap,
    title: 'Lightning Fast Trades',
    description: 'Execute trades in milliseconds with our high-performance trading engine.',
    color: 'text-primary',
    bg: 'bg-primary/10',
  },
  {
    icon: Shield,
    title: 'Secure Platform',
    description: 'Your funds and data are protected with enterprise-grade security.',
    color: 'text-success',
    bg: 'bg-success/10',
  },
  {
    icon: BarChart3,
    title: 'Advanced Charts',
    description: 'Professional candlestick charts with technical indicators.',
    color: 'text-warning',
    bg: 'bg-warning/10',
  },
  {
    icon: Wallet,
    title: 'Demo Account',
    description: 'Practice trading with $10,000 virtual balance risk-free.',
    color: 'text-primary',
    bg: 'bg-primary/10',
  },
  {
    icon: Clock,
    title: 'Multiple Expiries',
    description: 'Choose from 5 seconds to 1 hour expiry times.',
    color: 'text-success',
    bg: 'bg-success/10',
  },
  {
    icon: Globe,
    title: '24/7 Markets',
    description: 'Trade Forex and Crypto markets around the clock.',
    color: 'text-warning',
    bg: 'bg-warning/10',
  },
];

const FeaturesSection: React.FC = () => {
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Why Choose <span className="text-gradient">Bitoria Option</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Experience the next generation of binary options trading with our cutting-edge platform.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="glass-card p-6 hover:border-primary/30 transition-all duration-300 group"
            >
              <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon className={`w-6 h-6 ${feature.color}`} />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default React.memo(FeaturesSection);
