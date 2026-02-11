import React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    question: 'What is binary trading?',
    answer: 'Binary trading is a type of financial trading where you predict whether an asset\'s price will go up or down within a specific time frame. If your prediction is correct, you earn a profit (up to 95%). If incorrect, you lose your invested amount.',
  },
  {
    question: 'How much money do I need to start?',
    answer: 'You can start trading with as little as $10. We also offer a free demo account with $10,000 virtual balance so you can practice without risking real money.',
  },
  {
    question: 'How long does it take to withdraw funds?',
    answer: 'Withdrawal requests are typically processed within 24 hours. The actual time to receive funds depends on your chosen payment method - e-wallets are usually instant, while bank transfers may take 1-3 business days.',
  },
  {
    question: 'Is my money safe on the platform?',
    answer: 'Yes, we use enterprise-grade security including SSL encryption, two-factor authentication, and segregated client accounts. Your funds are stored separately from company operating funds.',
  },
  {
    question: 'What assets can I trade?',
    answer: 'We offer a wide range of assets including major Forex pairs (EUR/USD, GBP/USD), cryptocurrencies (BTC, ETH), commodities, and OTC markets that are available 24/7.',
  },
  {
    question: 'Can I trade on mobile?',
    answer: 'Absolutely! Our platform is fully responsive and optimized for mobile devices. You can trade from anywhere using your smartphone or tablet browser.',
  },
  {
    question: 'What are the trade expiry times?',
    answer: 'We offer flexible expiry times ranging from 5 seconds to 4 hours. You can choose the timeframe that best suits your trading strategy.',
  },
  {
    question: 'Do you offer any bonuses?',
    answer: 'Yes, we offer various bonuses including welcome bonuses for new users, deposit bonuses, and referral rewards. Check our promotions page for current offers.',
  },
];

const FAQSection: React.FC = () => {
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Frequently Asked <span className="text-gradient">Questions</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Everything you need to know about trading on our platform.
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="glass-card border border-border/50 rounded-xl px-6 data-[state=open]:border-primary/30 transition-colors duration-200"
              >
                <AccordionTrigger className="text-left text-foreground hover:text-primary hover:no-underline py-5 text-base font-medium">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* Bottom help text */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground">
            Still have questions?{' '}
            <a
              href="/support"
              className="text-primary hover:underline font-medium"
            >
              Contact our support team
            </a>
          </p>
        </div>
      </div>
    </section>
  );
};

export default React.memo(FAQSection);
