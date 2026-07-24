import React, { Suspense, lazy } from "react";
import { useLocation } from "react-router-dom";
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


// Critical path - load eagerly
import Index from "./pages/Index";

// Lazy load all other pages
const Login = lazy(() => import("./pages/auth/Login"));
const Signup = lazy(() => import("./pages/auth/Signup"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const AdminLogin = lazy(() => import("./pages/auth/AdminLogin"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Trading = lazy(() => import("./pages/Trading"));
const WalletPage = lazy(() => import("./pages/Wallet"));
const Market = lazy(() => import("./pages/Market"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Top = lazy(() => import("./pages/Top"));
const Signals = lazy(() => import("./pages/Signals"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Trades = lazy(() => import("./pages/Trades"));
const Settings = lazy(() => import("./pages/Settings"));
const Security = lazy(() => import("./pages/Security"));
const Profile = lazy(() => import("./pages/Profile"));
const SupportTickets = lazy(() => import("./pages/SupportTickets"));
const KYCSubmission = lazy(() => import("./pages/KYCSubmission"));
const Referral = lazy(() => import("./pages/Referral"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const PaymentCancel = lazy(() => import("./pages/PaymentCancel"));
const CryptoPaymentStatus = lazy(() => import("./pages/CryptoPaymentStatus"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CopyTrading = lazy(() => import("./pages/CopyTrading"));
const Tournaments = lazy(() => import("./pages/Tournaments"));
const TournamentDetail = lazy(() => import("./pages/TournamentDetail"));
const TournamentTrading = lazy(() => import("./pages/TournamentTrading"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const NewsArticle = lazy(() => import("./pages/NewsArticle"));
const Terms = lazy(() => import("./pages/Terms"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));

// Admin pages - lazy loaded
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminMarkets = lazy(() => import("./pages/admin/AdminMarkets"));
const AdminTrades = lazy(() => import("./pages/admin/AdminTrades"));
const AdminDeposits = lazy(() => import("./pages/admin/AdminDeposits"));
const AdminWithdrawals = lazy(() => import("./pages/admin/AdminWithdrawals"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminFeatures = lazy(() => import("./pages/admin/AdminFeatures"));
const AdminSignals = lazy(() => import("./pages/admin/AdminSignals"));
const AdminLeaderboard = lazy(() => import("./pages/admin/AdminLeaderboard"));
const AdminPaymentSettings = lazy(() => import("./pages/admin/AdminPaymentSettings"));
const AdminSupportTickets = lazy(() => import("./pages/admin/AdminSupportTickets"));
const AdminKYC = lazy(() => import("./pages/admin/AdminKYC"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminReferral = lazy(() => import("./pages/admin/AdminReferral"));
const AdminCopyTrading = lazy(() => import("./pages/admin/AdminCopyTrading"));
const AdminCopySignals = lazy(() => import("./pages/admin/AdminCopySignals"));
const AdminOTCSettings = lazy(() => import("./pages/admin/AdminOTCSettings"));
const AdminTestimonials = lazy(() => import("./pages/admin/AdminTestimonials"));
const AdminTournaments = lazy(() => import("./pages/admin/AdminTournaments"));
const AdminEmailSettings = lazy(() => import("./pages/admin/AdminEmailSettings"));
const CopySignals = lazy(() => import("./pages/CopySignals"));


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


// Loading fallback — YouTube-style skeleton, route-aware
const PageLoader = () => {
  const { pathname } = useLocation();
  const variant = pathname.startsWith("/admin")
    ? "admin"
    : pathname.startsWith("/trading") || pathname.startsWith("/tournament")
    ? "trading"
    : pathname.startsWith("/wallet") || pathname.startsWith("/transactions")
    ? "wallet"
    : "default";
  return <PageSkeleton variant={variant} />;
};

// Wrapper component to apply branding
function BrandingWrapper({ children }: { children: React.ReactNode }) {
  useBranding();
  // Preload common lazy routes on idle so navigation is instant (no skeleton flash)
  React.useEffect(() => {
    const idle = (cb: () => void) =>
      (window as any).requestIdleCallback
        ? (window as any).requestIdleCallback(cb, { timeout: 2000 })
        : setTimeout(cb, 1200);
    idle(() => {
      import("./pages/Dashboard");
      import("./pages/Trading");
      import("./pages/Wallet");
      import("./pages/Market");
      import("./pages/Trades");
      import("./pages/Transactions");
      import("./pages/Profile");
      import("./pages/Settings");
      import("./pages/CopyTrading");
      import("./pages/Referral");
      import("./pages/Top");
      import("./pages/Signals");
      import("./pages/Security");
    });
  }, []);
  return <>{children}</>;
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
