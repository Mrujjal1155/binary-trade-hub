import React from 'react';
import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Michael Chen',
    role: 'Day Trader',
    location: 'Singapore',
    avatar: 'MC',
    rating: 5,
    review: 'The platform is incredibly fast and reliable. I\'ve been trading for 2 years now and the execution speed is unmatched. Withdrawals are always processed within 24 hours.',
  },
  {
    name: 'Sarah Johnson',
    role: 'Part-time Trader',
    location: 'United Kingdom',
    avatar: 'SJ',
    rating: 5,
    review: 'Started with the demo account and learned so much. Now I\'m making consistent profits. The 95% payout rate is one of the best in the industry!',
  },
  {
    name: 'Ahmed Hassan',
    role: 'Professional Trader',
    location: 'UAE',
    avatar: 'AH',
    rating: 5,
    review: 'Excellent customer support and a clean interface. The mobile experience is just as good as desktop. Highly recommend for both beginners and pros.',
  },
  {
    name: 'Elena Rodriguez',
    role: 'Forex Trader',
    location: 'Spain',
    avatar: 'ER',
    rating: 4,
    review: 'Great variety of assets to trade. The charts are professional grade and the indicators help me make better decisions. Very satisfied with my experience.',
  },
  {
    name: 'James Wilson',
    role: 'Crypto Enthusiast',
    location: 'Australia',
    avatar: 'JW',
    rating: 5,
    review: 'Finally a platform that offers crypto trading with proper tools. The OTC markets are available 24/7 which is perfect for my schedule.',
  },
  {
    name: 'Priya Sharma',
    role: 'New Trader',
    location: 'India',
    avatar: 'PS',
    rating: 5,
    review: 'As a beginner, I found this platform very easy to use. The signals feature helped me learn trading strategies. Already made my first withdrawal!',
  },
];

const TestimonialsSection: React.FC = () => {
  return (
    <section className="py-24 relative bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            What People <span className="text-gradient">Say About Us</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands of satisfied traders who trust our platform every day.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="glass-card p-6 hover:border-primary/30 transition-all duration-300 relative group"
            >
              {/* Quote icon */}
              <Quote className="absolute top-4 right-4 w-8 h-8 text-primary/20 group-hover:text-primary/40 transition-colors" />
              
              {/* Rating stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < testimonial.rating
                        ? 'text-warning fill-warning'
                        : 'text-muted-foreground/30'
                    }`}
                  />
                ))}
              </div>

              {/* Review text */}
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                "{testimonial.review}"
              </p>

              {/* User info */}
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                  {testimonial.avatar}
                </div>
                
                <div>
                  <h4 className="font-semibold text-foreground">{testimonial.name}</h4>
                  <p className="text-xs text-muted-foreground">
                    {testimonial.role} • {testimonial.location}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Trust indicators */}
        <div className="flex flex-wrap justify-center gap-8 mt-16 pt-8 border-t border-border/50">
          <div className="text-center">
            <div className="text-3xl font-bold text-primary">50K+</div>
            <div className="text-sm text-muted-foreground">Active Traders</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-success">4.8/5</div>
            <div className="text-sm text-muted-foreground">Average Rating</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-primary">$10M+</div>
            <div className="text-sm text-muted-foreground">Paid Out</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-success">24/7</div>
            <div className="text-sm text-muted-foreground">Support</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
