import React, { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import { useBranding } from '@/hooks/useBranding';
const ContentDialog = lazy(() => import('@/components/ContentDialog'));

const Footer: React.FC = () => {
  const { branding } = useBranding();
  const [openDialog, setOpenDialog] = useState<string | null>(null);

  return (
    <footer className="bg-secondary/30 border-t border-border/50">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              {branding.logoUrl ? (
                <img src={branding.logoUrl} alt={branding.siteName} className="w-10 h-10 rounded-xl object-contain" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
              )}
              <span className="text-xl font-bold text-foreground">{branding.siteName}</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              {branding.siteDescription}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Home</Link></li>
              <li><Link to="/market" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Markets</Link></li>
              <li><Link to="/about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About</Link></li>
              <li><Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</Link></li>
              <li><Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Blog</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Support</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => setOpenDialog('help_center')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Help Center
                </button>
              </li>
              <li><Link to="/support" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact Us</Link></li>
              <li><a href="/#faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">FAQ</a></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Legal</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <button onClick={() => setOpenDialog('risk_disclosure')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Risk Disclosure
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Risk Warning */}
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 mb-8">
          <p className="text-xs text-muted-foreground">
            <strong className="text-destructive">Risk Warning:</strong> Trading binary options involves substantial risk of loss and is not suitable for all investors. 
            Past performance is not indicative of future results. Please trade responsibly and only with funds you can afford to lose.
          </p>
        </div>

        {/* Copyright */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 pt-8 border-t border-border/50">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {branding.siteName}. All rights reserved.
          </p>
        </div>
      </div>

      {/* Content Dialogs */}
      {openDialog && (
        <Suspense fallback={null}>
          <ContentDialog contentKey="help_center" open={openDialog === 'help_center'} onOpenChange={(open) => !open && setOpenDialog(null)} />
          <ContentDialog contentKey="terms_of_service" open={openDialog === 'terms_of_service'} onOpenChange={(open) => !open && setOpenDialog(null)} />
          <ContentDialog contentKey="privacy_policy" open={openDialog === 'privacy_policy'} onOpenChange={(open) => !open && setOpenDialog(null)} />
          <ContentDialog contentKey="risk_disclosure" open={openDialog === 'risk_disclosure'} onOpenChange={(open) => !open && setOpenDialog(null)} />
        </Suspense>
      )}
    </footer>
  );
};

export default Footer;
