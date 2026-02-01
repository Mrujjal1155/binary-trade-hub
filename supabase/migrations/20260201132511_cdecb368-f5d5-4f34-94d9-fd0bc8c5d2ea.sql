-- Create testimonials table for dynamic reviews
CREATE TABLE public.testimonials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Trader',
  location TEXT NOT NULL DEFAULT 'Unknown',
  avatar_initials TEXT NOT NULL DEFAULT 'XX',
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  review TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- Anyone can view active testimonials
CREATE POLICY "Anyone can view active testimonials"
ON public.testimonials
FOR SELECT
USING (is_active = true);

-- Admins can manage all testimonials
CREATE POLICY "Admins can manage testimonials"
ON public.testimonials
FOR ALL
USING (is_admin());

-- Create trigger for updated_at
CREATE TRIGGER update_testimonials_updated_at
BEFORE UPDATE ON public.testimonials
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default testimonials
INSERT INTO public.testimonials (name, role, location, avatar_initials, rating, review, display_order) VALUES
('Michael Chen', 'Day Trader', 'Singapore', 'MC', 5, 'The platform is incredibly fast and reliable. I''ve been trading for 2 years now and the execution speed is unmatched. Withdrawals are always processed within 24 hours.', 1),
('Sarah Johnson', 'Part-time Trader', 'United Kingdom', 'SJ', 5, 'Started with the demo account and learned so much. Now I''m making consistent profits. The 95% payout rate is one of the best in the industry!', 2),
('Ahmed Hassan', 'Professional Trader', 'UAE', 'AH', 5, 'Excellent customer support and a clean interface. The mobile experience is just as good as desktop. Highly recommend for both beginners and pros.', 3),
('Elena Rodriguez', 'Forex Trader', 'Spain', 'ER', 4, 'Great variety of assets to trade. The charts are professional grade and the indicators help me make better decisions. Very satisfied with my experience.', 4),
('James Wilson', 'Crypto Enthusiast', 'Australia', 'JW', 5, 'Finally a platform that offers crypto trading with proper tools. The OTC markets are available 24/7 which is perfect for my schedule.', 5),
('Priya Sharma', 'New Trader', 'India', 'PS', 5, 'As a beginner, I found this platform very easy to use. The signals feature helped me learn trading strategies. Already made my first withdrawal!', 6);