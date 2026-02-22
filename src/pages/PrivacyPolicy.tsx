import React from 'react';
import PageSEO from '@/components/PageSEO';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';

const PrivacyPolicy: React.FC = () => {
  return (
    <>
      <PageSEO
        title="Privacy Policy"
        description="Bitoria Option's Privacy Policy explains how we collect, use, and protect your personal data when you use our binary options trading platform."
        path="/privacy"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy' },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-20">
        <article className="container mx-auto px-4 py-16 max-w-4xl prose prose-invert">
          <h1 className="text-4xl font-bold text-foreground mb-2">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: February 2026</p>

          <section className="space-y-6 text-muted-foreground">
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">1. Information We Collect</h2>
              <p>We collect information you provide directly, such as your name, email address, phone number, and identity documents during registration and KYC verification. We also automatically collect usage data including IP address, browser type, device information, and trading activity.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">2. How We Use Your Information</h2>
              <p>We use your information to: (a) provide and maintain our trading services; (b) process deposits and withdrawals; (c) verify your identity for regulatory compliance; (d) communicate with you about your account; (e) improve our Platform and user experience; (f) detect and prevent fraud.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">3. Data Security</h2>
              <p>We implement industry-standard security measures including SSL/TLS encryption, secure data storage, access controls, and regular security audits to protect your personal information from unauthorized access, disclosure, or destruction.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">4. Data Sharing</h2>
              <p>We do not sell your personal information to third parties. We may share your data with: (a) payment processors to facilitate transactions; (b) identity verification services for KYC compliance; (c) law enforcement when required by law; (d) service providers who assist in operating our Platform.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">5. Cookies</h2>
              <p>We use cookies and similar technologies to enhance your experience, remember your preferences, analyze usage patterns, and maintain session security. You can control cookie settings through your browser preferences.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">6. Data Retention</h2>
              <p>We retain your personal data for as long as your account is active or as needed to provide services. We may also retain certain information as required by law, to resolve disputes, and to enforce our agreements.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">7. Your Rights</h2>
              <p>You have the right to: (a) access your personal data; (b) correct inaccurate information; (c) request deletion of your data (subject to legal obligations); (d) withdraw consent for data processing; (e) export your data in a portable format.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">8. Children's Privacy</h2>
              <p>Our Platform is not intended for individuals under the age of 18. We do not knowingly collect personal information from children. If we become aware that a child has provided us with personal data, we will take steps to delete such information.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">9. Changes to This Policy</h2>
              <p>We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page with an updated revision date.</p>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-foreground mb-3">10. Contact Us</h2>
              <p>If you have questions about this Privacy Policy or your personal data, contact us at <a href="mailto:support@bitoria.net" className="text-primary hover:underline">support@bitoria.net</a>.</p>
            </div>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
};

export default PrivacyPolicy;
