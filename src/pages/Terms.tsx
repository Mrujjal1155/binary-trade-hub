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
              <h2 className="text-xl font-semibold text-foreground mb-3">7. Platform Rules</h2>
              <ul className="list-disc list-inside space-y-2">
                <li>All deposits and withdrawals must be made using a personal wallet or payment method that belongs to the KYC-verified account holder. Third-party payments are strictly prohibited.</li>
                <li>Users must use the same payment gateway for withdrawals as the one used for deposits. Cross-gateway deposits and withdrawals are not permitted.</li>
                <li>Using multiple payment gateways for depositing and withdrawing funds is considered a violation and may result in account suspension or permanent block.</li>
                <li>Creating or operating multiple accounts by the same individual is strictly forbidden. If multiple accounts are found to be owned or operated by the same person, all associated accounts will be permanently blocked and funds may be forfeited.</li>
                <li>Any attempt to exploit Platform promotions, bonuses, or referral programs through fraudulent means will result in immediate account termination.</li>
                <li>Users must not share their account credentials with any third party. Any activity performed under your account is your sole responsibility.</li>
                <li>Engaging in any form of market manipulation, including but not limited to using automated bots, scripts, or exploiting system vulnerabilities, is strictly prohibited.</li>
                <li>Users found engaging in money laundering, terrorist financing, or any other illegal financial activity will have their accounts blocked immediately and reported to relevant authorities.</li>
                <li>Providing false, misleading, or fraudulent information during registration, KYC verification, or any other process is grounds for permanent account termination.</li>
                <li>The Platform reserves the right to request additional identity verification at any time. Failure to comply within the specified timeframe may result in account restrictions.</li>
                <li>Chargebacks or payment disputes initiated without prior communication with our support team will be treated as fraudulent activity and may result in account blocking.</li>
                <li>Users must comply with all applicable local, national, and international laws and regulations while using the Platform.</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">8. Prohibited Activities</h2>
              <p>You agree not to: (a) use the Platform for any illegal purpose; (b) attempt to manipulate or interfere with the Platform's operations; (c) create multiple accounts; (d) use automated bots or scripts without authorization; (e) engage in money laundering or fraudulent activities; (f) use VPN or proxy services to circumvent geographic restrictions; (g) engage in collusion with other users to manipulate outcomes.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">9. Intellectual Property</h2>
              <p>All content, trademarks, logos, and software on the Platform are the property of Bitoria Option or its licensors. You may not reproduce, distribute, or create derivative works without our prior written consent.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">10. Limitation of Liability</h2>
              <p>To the maximum extent permitted by law, Bitoria Option shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the Platform, including but not limited to loss of profits, data, or business opportunities.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">11. Account Suspension & Termination</h2>
              <p>We reserve the right to suspend, restrict, or permanently terminate any account that violates these Terms or Platform Rules without prior notice. In the event of account termination due to rule violations, the Platform is not obligated to return any remaining balance. Users whose accounts are blocked may only request withdrawal of verified legitimate funds, subject to review.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">12. Modifications</h2>
              <p>We reserve the right to modify these Terms at any time. Changes will be effective immediately upon posting on the Platform. Your continued use of the Platform after any changes constitutes acceptance of the modified Terms.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">13. Contact</h2>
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
