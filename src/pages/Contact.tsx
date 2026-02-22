import React from 'react';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { Mail, MessageSquare, Clock, MapPin } from 'lucide-react';

const Contact: React.FC = () => {
  return (
    <>
      <PageSEO
        title="Contact Us"
        description="Get in touch with Bitoria Option support team. We're available 24/7 to help you with account issues, trading questions, deposits, withdrawals, and more."
        path="/contact"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        <section className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">Contact Us</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Have a question or need assistance? Our dedicated support team is here to help you 24 hours a day, 7 days a week.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {/* Contact Info */}
            <div className="space-y-8">
              <h2 className="text-2xl font-bold text-foreground">Get In Touch</h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Mail className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Email Support</h3>
                    <p className="text-muted-foreground text-sm">For general inquiries and account-related questions</p>
                    <a href="mailto:support@bitoria.net" className="text-primary hover:underline text-sm">support@bitoria.net</a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Live Support Tickets</h3>
                    <p className="text-muted-foreground text-sm">Submit a ticket through your dashboard for fastest response</p>
                    <a href="/support" className="text-primary hover:underline text-sm">Open a Support Ticket</a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <Clock className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Response Time</h3>
                    <p className="text-muted-foreground text-sm">We typically respond within 1-2 hours during business days and within 24 hours on weekends.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <MapPin className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Headquarters</h3>
                    <p className="text-muted-foreground text-sm">Bitoria Option operates globally, serving traders in over 50 countries worldwide.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* FAQ Quick Links */}
            <div className="p-8 rounded-xl bg-card border border-border">
              <h2 className="text-2xl font-bold text-foreground mb-6">Frequently Asked Questions</h2>
              <div className="space-y-4">
                {[
                  { q: 'How do I deposit funds?', a: 'Go to your Wallet page and choose from multiple payment methods including crypto, bank transfer, and mobile payments.' },
                  { q: 'How long do withdrawals take?', a: 'Withdrawal requests are typically processed within 1-24 hours depending on the payment method.' },
                  { q: 'Is my money safe?', a: 'Yes. We use bank-grade encryption and segregated accounts to protect your funds at all times.' },
                  { q: 'Can I use a demo account?', a: 'Absolutely! Every new account comes with a free $10,000 demo balance for practice trading.' },
                  { q: 'What markets can I trade?', a: 'Trade Forex currency pairs, major cryptocurrencies like BTC and ETH, and OTC markets available 24/7.' },
                ].map((faq) => (
                  <details key={faq.q} className="group">
                    <summary className="cursor-pointer font-medium text-foreground hover:text-primary transition-colors py-2">
                      {faq.q}
                    </summary>
                    <p className="text-sm text-muted-foreground pl-4 pb-2">{faq.a}</p>
                  </details>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t border-border">
                <a href="/#faq" className="text-primary hover:underline text-sm">View All FAQs →</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default Contact;
