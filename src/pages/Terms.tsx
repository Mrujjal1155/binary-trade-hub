import React from 'react';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';

const Terms: React.FC = () => {
  return (
    <>
      <PageSEO
        title="Terms of Service"
        description="Read Bitoria Option's Terms of Service. Understand the rules, responsibilities, and conditions for using our binary options trading platform."
        path="/terms"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Terms of Service', path: '/terms' },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        <article className="container mx-auto px-4 py-16 max-w-4xl prose prose-invert">
          <h1 className="text-4xl font-bold text-foreground mb-2">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: February 2026</p>

          <section className="space-y-6 text-muted-foreground">
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">1. Acceptance of Terms</h2>
              <p>By accessing or using the Bitoria Option platform ("Platform"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you must not use the Platform. These Terms constitute a legally binding agreement between you and Bitoria Option.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">2. Eligibility</h2>
              <p>You must be at least 18 years of age (or the legal age in your jurisdiction) to use this Platform. By registering an account, you represent and warrant that you meet the eligibility requirements and that all information you provide is accurate and complete.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">3. Account Registration</h2>
              <p>To access certain features, you must create an account. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You must immediately notify us of any unauthorized use of your account.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">4. Trading Services</h2>
              <p>Bitoria Option provides binary options trading services on Forex, cryptocurrency, and OTC markets. All trades are executed at market prices displayed on the Platform. The Platform offers both real and demo trading accounts. Demo accounts use virtual funds and do not involve real money.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">5. Risk Disclosure</h2>
              <p>Trading binary options involves substantial risk of loss. You may lose some or all of your invested capital. Past performance is not indicative of future results. You should only trade with funds you can afford to lose. We strongly recommend that you seek independent financial advice before trading.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">6. Deposits and Withdrawals</h2>
              <p>Deposits are processed instantly or within a few minutes depending on the payment method. Withdrawal requests are processed within 1-24 hours. We reserve the right to request identity verification (KYC) before processing withdrawals. Minimum deposit and withdrawal amounts may apply.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">7. Prohibited Activities</h2>
              <p>You agree not to: (a) use the Platform for any illegal purpose; (b) attempt to manipulate or interfere with the Platform's operations; (c) create multiple accounts; (d) use automated bots or scripts without authorization; (e) engage in money laundering or fraudulent activities.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">8. Intellectual Property</h2>
              <p>All content, trademarks, logos, and software on the Platform are the property of Bitoria Option or its licensors. You may not reproduce, distribute, or create derivative works without our prior written consent.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">9. Limitation of Liability</h2>
              <p>To the maximum extent permitted by law, Bitoria Option shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the Platform, including but not limited to loss of profits, data, or business opportunities.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">10. Modifications</h2>
              <p>We reserve the right to modify these Terms at any time. Changes will be effective immediately upon posting on the Platform. Your continued use of the Platform after any changes constitutes acceptance of the modified Terms.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">11. Contact</h2>
              <p>If you have any questions about these Terms, please contact us at <a href="mailto:support@bitoria.net" className="text-primary hover:underline">support@bitoria.net</a>.</p>
            </div>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
};

export default Terms;
