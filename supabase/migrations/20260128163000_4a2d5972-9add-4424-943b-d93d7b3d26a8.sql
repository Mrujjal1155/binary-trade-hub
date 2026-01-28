-- Create support tickets table
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ticket replies table
CREATE TABLE public.ticket_replies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  message TEXT NOT NULL,
  is_admin_reply BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create platform content table for Terms, Privacy, Help content
CREATE TABLE public.platform_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_content ENABLE ROW LEVEL SECURITY;

-- Support tickets policies
CREATE POLICY "Users can create tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own tickets" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all tickets" ON public.support_tickets
  FOR SELECT USING (is_admin());

CREATE POLICY "Admins can update tickets" ON public.support_tickets
  FOR UPDATE USING (is_admin());

-- Ticket replies policies
CREATE POLICY "Users can view replies on own tickets" ON public.ticket_replies
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets 
      WHERE id = ticket_replies.ticket_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all replies" ON public.ticket_replies
  FOR SELECT USING (is_admin());

CREATE POLICY "Users can create replies on own tickets" ON public.ticket_replies
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.support_tickets 
      WHERE id = ticket_replies.ticket_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can create replies" ON public.ticket_replies
  FOR INSERT WITH CHECK (is_admin());

-- Platform content policies
CREATE POLICY "Anyone can view content" ON public.platform_content
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage content" ON public.platform_content
  FOR ALL USING (is_admin());

-- Create trigger for updated_at
CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default content
INSERT INTO public.platform_content (key, title, content) VALUES
('terms_of_service', 'Terms of Service', '# Terms of Service

## 1. Acceptance of Terms
By accessing and using this trading platform, you accept and agree to be bound by these Terms of Service.

## 2. Trading Risks
Trading involves significant risk. You may lose some or all of your invested capital. Never trade with money you cannot afford to lose.

## 3. Demo Account
The demo account is for practice purposes only. Virtual funds cannot be withdrawn or converted to real money.

## 4. Account Security
You are responsible for maintaining the confidentiality of your account credentials.

## 5. Prohibited Activities
- Market manipulation
- Using automated trading bots without permission
- Multiple accounts per user

## 6. Modifications
We reserve the right to modify these terms at any time.'),

('privacy_policy', 'Privacy Policy', '# Privacy Policy

## 1. Information We Collect
- Personal information (name, email)
- Trading activity and history
- Device and browser information

## 2. How We Use Your Information
- To provide and improve our services
- To process transactions
- To communicate with you
- To ensure platform security

## 3. Data Security
We implement industry-standard security measures to protect your data.

## 4. Third-Party Services
We may share data with trusted third-party service providers.

## 5. Your Rights
You have the right to access, correct, or delete your personal data.

## 6. Contact Us
For privacy concerns, please contact our support team.'),

('help_center', 'Help Center', '# Help Center

## Getting Started
1. Create an account
2. Verify your email
3. Start with demo trading
4. When ready, deposit funds for real trading

## Trading Guide
- **Call**: Predict price will go UP
- **Put**: Predict price will go DOWN
- Set your trade amount and expiry time
- Wait for the result

## Account Types
- **Demo Account**: Practice with $10,000 virtual funds
- **Real Account**: Trade with real money

## Deposits & Withdrawals
- Minimum deposit: Contact support
- Withdrawal processing: 24-48 hours
- Supported methods: Check wallet section

## FAQ
**Q: Is my money safe?**
A: We use industry-standard security measures.

**Q: How do I reset my demo balance?**
A: Contact support to reset your demo balance.

**Q: Can I change my email?**
A: Contact support for account changes.

## Contact Support
Create a support ticket for any questions or issues.');