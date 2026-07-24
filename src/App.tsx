import React, { Suspense, lazy } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import VercelTools from "@/components/VercelTools";
import PageSkeleton from "@/components/PageSkeleton";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import ImpersonationBanner from "@/components/admin/ImpersonationBanner";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { DemoModeProvider } from "@/contexts/DemoModeContext";
import { TradingProvider } from "@/contexts/TradingContext";
import { ThemeProvider } from "next-themes";
import { useBranding } from "@/hooks/useBranding";
import BlockedAccountGuard from "@/components/BlockedAccountGuard";
import TelegramAuthGate from "@/components/telegram/TelegramAuthGate";
import { AnimatedRoutes } from "@/components/transitions";
import { loadRouteModule, preloadInteractiveRoutes, preloadSameOriginLink } from "@/lib/routePreloader";


// Critical path - load eagerly
import Index from "./pages/Index";

// Lazy load pages; navigation preloads/waits safely so the current page doesn't blink while chunks load.
const Login = lazy(() => loadRouteModule("/login"));
const Signup = lazy(() => loadRouteModule("/signup"));
const ForgotPassword = lazy(() => loadRouteModule("/forgot-password"));
const ResetPassword = lazy(() => loadRouteModule("/reset-password"));
const AdminLogin = lazy(() => loadRouteModule("/admin/login"));
const Dashboard = lazy(() => loadRouteModule("/dashboard"));
const Trading = lazy(() => loadRouteModule("/trading"));
const WalletPage = lazy(() => loadRouteModule("/wallet"));
const Market = lazy(() => loadRouteModule("/market"));
const Analytics = lazy(() => loadRouteModule("/analytics"));
const Top = lazy(() => loadRouteModule("/top"));
const Signals = lazy(() => loadRouteModule("/signals"));
const Transactions = lazy(() => loadRouteModule("/transactions"));
const Trades = lazy(() => loadRouteModule("/trades"));
const Settings = lazy(() => loadRouteModule("/settings"));
const Security = lazy(() => loadRouteModule("/security"));
const Profile = lazy(() => loadRouteModule("/profile"));
const SupportTickets = lazy(() => loadRouteModule("/support"));
const KYCSubmission = lazy(() => loadRouteModule("/kyc"));
const Referral = lazy(() => loadRouteModule("/referral"));
const PaymentSuccess = lazy(() => loadRouteModule("/payment/success"));
const PaymentCancel = lazy(() => loadRouteModule("/payment/cancel"));
const CryptoPaymentStatus = lazy(() => loadRouteModule("/crypto-status"));
const NotFound = lazy(() => loadRouteModule("/not-found"));
const CopyTrading = lazy(() => loadRouteModule("/copy-trading"));
const CopySignals = lazy(() => loadRouteModule("/copy-signals"));
const Tournaments = lazy(() => loadRouteModule("/tournaments"));
const TournamentDetail = lazy(() => loadRouteModule("/tournament-detail"));
const TournamentTrading = lazy(() => loadRouteModule("/tournament-trading"));
const About = lazy(() => loadRouteModule("/about"));
const Contact = lazy(() => loadRouteModule("/contact"));
const Blog = lazy(() => loadRouteModule("/blog"));
const BlogArticle = lazy(() => loadRouteModule("/blog-article"));
const NewsArticle = lazy(() => loadRouteModule("/news-article"));
const Terms = lazy(() => loadRouteModule("/terms"));
const PrivacyPolicy = lazy(() => loadRouteModule("/privacy"));
const AdminDashboard = lazy(() => loadRouteModule("/admin"));
const AdminUsers = lazy(() => loadRouteModule("/admin/users"));
const AdminMarkets = lazy(() => loadRouteModule("/admin/markets"));
const AdminTrades = lazy(() => loadRouteModule("/admin/trades"));
const AdminDeposits = lazy(() => loadRouteModule("/admin/deposits"));
const AdminWithdrawals = lazy(() => loadRouteModule("/admin/withdrawals"));
const AdminSettings = lazy(() => loadRouteModule("/admin/settings"));
const AdminFeatures = lazy(() => loadRouteModule("/admin/features"));
const AdminSignals = lazy(() => loadRouteModule("/admin/signals"));
const AdminLeaderboard = lazy(() => loadRouteModule("/admin/leaderboard"));
const AdminPaymentSettings = lazy(() => loadRouteModule("/admin/payment-settings"));
const AdminSupportTickets = lazy(() => loadRouteModule("/admin/support"));
const AdminKYC = lazy(() => loadRouteModule("/admin/kyc"));
const AdminNotifications = lazy(() => loadRouteModule("/admin/notifications"));
const AdminReferral = lazy(() => loadRouteModule("/admin/referral"));
const AdminCopyTrading = lazy(() => loadRouteModule("/admin/copy-trading"));
const AdminCopySignals = lazy(() => loadRouteModule("/admin/copy-signals"));
const AdminOTCSettings = lazy(() => loadRouteModule("/admin/otc"));
const AdminTestimonials = lazy(() => loadRouteModule("/admin/testimonials"));
const AdminTournaments = lazy(() => loadRouteModule("/admin/tournaments"));
const AdminEmailSettings = lazy(() => loadRouteModule("/admin/email-settings"));


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute - fewer refetches, still fresh
      gcTime: 1000 * 60 * 10, // 10 minutes cache retention
      refetchOnWindowFocus: false, // avoid noisy refetches; real-time paths use their own polling
      refetchOnReconnect: true,
      retry: 1,
      networkMode: "offlineFirst",
    },
    mutations: {
      retry: 0,
    },
  },
});


// Loading fallback — route-aware skeleton matching each page layout
const PageLoader = () => {
  const { pathname } = useLocation();
  const p = pathname;
  const variant: React.ComponentProps<typeof PageSkeleton>["variant"] =
    p.startsWith("/admin") ? "admin"
    : p === "/" ? "landing"
    : p === "/login" || p === "/signup" || p === "/forgot-password" || p === "/reset-password" ? "auth"
    : p.startsWith("/trading") || p.startsWith("/demo") || (p.startsWith("/tournament/") && p.endsWith("/trade")) ? "trading"
    : p.startsWith("/wallet") || p.startsWith("/transactions") ? "wallet"
    : p.startsWith("/dashboard") ? "dashboard"
    : p.startsWith("/market") ? "market"
    : p.startsWith("/trades") || p.startsWith("/history") || p.startsWith("/analytics") ? "trades"
    : p.startsWith("/signals") ? "signals"
    : p.startsWith("/copy-trading") || p.startsWith("/copy-signals") ? "copy"
    : p.startsWith("/tournaments") || p.startsWith("/tournament") ? "tournaments"
    : p.startsWith("/profile") || p.startsWith("/settings") || p.startsWith("/security") || p.startsWith("/kyc") || p.startsWith("/referral") || p.startsWith("/support") ? "profile"
    : "default";
  return <PageSkeleton variant={variant} />;
};

// Wrapper component to apply branding
function BrandingWrapper({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [routeLoading, setRouteLoading] = React.useState(false);
  const loadingTimer = React.useRef<number>();
  useBranding();

  React.useEffect(() => {
    return preloadInteractiveRoutes(pathname);
  }, [pathname]);

  React.useEffect(() => {
    const finishRouteLoad = () => {
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
      loadingTimer.current = window.setTimeout(() => setRouteLoading(false), 80);
    };

    const handleLinkClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return;

      const routeModule = preloadSameOriginLink(anchor.href);
      if (!routeModule) return;

      event.preventDefault();
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
      setRouteLoading(true);

      void routeModule
        .catch(() => undefined)
        .finally(() => {
          navigate(`${url.pathname}${url.search}${url.hash}`);
          finishRouteLoad();
        });
    };

    const handleLinkIntent = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      void preloadSameOriginLink(anchor.href);
    };

    const passiveCapture = { capture: true, passive: true };
    document.addEventListener("click", handleLinkClick, true);
    document.addEventListener("pointerdown", handleLinkIntent, passiveCapture);
    document.addEventListener("touchstart", handleLinkIntent, passiveCapture);
    document.addEventListener("mouseover", handleLinkIntent, passiveCapture);
    document.addEventListener("focusin", handleLinkIntent, true);

    return () => {
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
      document.removeEventListener("click", handleLinkClick, true);
      document.removeEventListener("pointerdown", handleLinkIntent, passiveCapture);
      document.removeEventListener("touchstart", handleLinkIntent, passiveCapture);
      document.removeEventListener("mouseover", handleLinkIntent, passiveCapture);
      document.removeEventListener("focusin", handleLinkIntent, true);
    };
  }, [navigate]);

  return (
    <>
      {routeLoading && (
        <div className="fixed inset-x-0 top-0 z-[10000] h-0.5 bg-primary/20">
          <div className="h-full w-2/5 animate-route-progress bg-primary shadow-[0_0_14px_hsl(var(--primary)/0.55)]" />
        </div>
      )}
      {children}
    </>
  );
}

function App() {
  return (
    <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" storageKey="theme" enableSystem={false}>
        <AuthProvider>
          <DemoModeProvider>
            <TradingProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
              <BrandingWrapper>
                  <ImpersonationBanner />
                  <TelegramAuthGate>
                    <Suspense fallback={<PageLoader />}>
                    <BlockedAccountGuard>
                    <AnimatedRoutes>
                    <Routes>

                      {/* Public Routes */}
                      <Route path="/" element={<Index />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/signup" element={<Signup />} />
                      <Route path="/forgot-password" element={<ForgotPassword />} />
                      <Route path="/reset-password" element={<ResetPassword />} />
                      <Route path="/demo" element={<Trading />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/blog" element={<Blog />} />
                      <Route path="/blog/news/:slug" element={<NewsArticle />} />
                      <Route path="/blog/:slug" element={<BlogArticle />} />
                      <Route path="/terms" element={<Terms />} />
                      <Route path="/privacy" element={<PrivacyPolicy />} />
                      
                      {/* User Routes */}
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/trading" element={<Trading />} />
                      <Route path="/wallet" element={<WalletPage />} />
                      <Route path="/market" element={<Market />} />
                      <Route path="/analytics" element={<Analytics />} />
                      <Route path="/top" element={<Top />} />
                      <Route path="/leaderboard" element={<Top />} />
                      <Route path="/signals" element={<Signals />} />
                      <Route path="/transactions" element={<Transactions />} />
                      <Route path="/trades" element={<Trades />} />
                      <Route path="/history" element={<Trades />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/security" element={<Security />} />
                      <Route path="/support" element={<SupportTickets />} />
                      <Route path="/support-tickets" element={<SupportTickets />} />
                      <Route path="/kyc" element={<KYCSubmission />} />
                      <Route path="/referral" element={<Referral />} />
                      <Route path="/help" element={<Settings />} />
                      <Route path="/copy-trading" element={<CopyTrading />} />
                      <Route path="/copy-signals" element={<CopySignals />} />
                      <Route path="/tournaments" element={<Tournaments />} />
                      <Route path="/tournament/:id" element={<TournamentDetail />} />
                      <Route path="/tournament/:id/trade" element={<TournamentTrading />} />
                      <Route path="/more" element={<Settings />} />
                      
                      {/* Payment Routes */}
                      <Route path="/payment/success" element={<PaymentSuccess />} />
                      <Route path="/payment/cancel" element={<PaymentCancel />} />
                      <Route path="/crypto-status" element={<CryptoPaymentStatus />} />
                      <Route path="/crypto-payment-status" element={<CryptoPaymentStatus />} />
                      
                      {/* Admin Routes */}
                      <Route path="/admin/login" element={<AdminLogin />} />
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/admin/users" element={<AdminUsers />} />
                      <Route path="/admin/kyc" element={<AdminKYC />} />
                      <Route path="/admin/deposits" element={<AdminDeposits />} />
                      <Route path="/admin/withdrawals" element={<AdminWithdrawals />} />
                      <Route path="/admin/markets" element={<AdminMarkets />} />
                      <Route path="/admin/trades" element={<AdminTrades />} />
                      <Route path="/admin/features" element={<AdminFeatures />} />
                      <Route path="/admin/signals" element={<AdminSignals />} />
                      <Route path="/admin/support" element={<AdminSupportTickets />} />
                      <Route path="/admin/notifications" element={<AdminNotifications />} />
                      <Route path="/admin/leaderboard" element={<AdminLeaderboard />} />
                      <Route path="/admin/referral" element={<AdminReferral />} />
                      <Route path="/admin/copy-trading" element={<AdminCopyTrading />} />
                      <Route path="/admin/copy-signals" element={<AdminCopySignals />} />
                      <Route path="/admin/tournaments" element={<AdminTournaments />} />
                      <Route path="/admin/otc" element={<AdminOTCSettings />} />
                      <Route path="/admin/testimonials" element={<AdminTestimonials />} />
                      <Route path="/admin/payments" element={<AdminPaymentSettings />} />
                      <Route path="/admin/payment-settings" element={<AdminPaymentSettings />} />
                      <Route path="/admin/blinkpay" element={<Navigate to="/admin/payment-settings" replace />} />
                      <Route path="/admin/blinkpay-settings" element={<Navigate to="/admin/payment-settings" replace />} />
                      <Route path="/admin/email-settings" element={<AdminEmailSettings />} />
                      <Route path="/admin/settings" element={<AdminSettings />} />
                      
                      {/* Catch-all */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                    </AnimatedRoutes>
                    </BlockedAccountGuard>
                    </Suspense>
                  </TelegramAuthGate>

                </BrandingWrapper>
              </BrowserRouter>
            </TooltipProvider>
          </TradingProvider>
          </DemoModeProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
    <VercelTools />
    </HelmetProvider>
  );
}

export default App;
