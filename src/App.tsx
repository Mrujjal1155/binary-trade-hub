import React, { Suspense } from "react";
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
import { useAuth } from "@/contexts/AuthContext";
import { useBranding } from "@/hooks/useBranding";
import BlockedAccountGuard from "@/components/BlockedAccountGuard";
import TelegramAuthGate from "@/components/telegram/TelegramAuthGate";
import { AnimatedRoutes } from "@/components/transitions";
import AppSidebar, { PersistentSidebarProvider } from "@/components/dashboard/AppSidebar";
import { getLoadedRouteModule, loadRouteModule, preloadInteractiveRoutes, preloadSameOriginLink, type RouteKey } from "@/lib/routePreloader";


// Critical path - load eagerly
import Index from "./pages/Index";
import DashboardPage from "./pages/Dashboard";
import TradingPage from "./pages/Trading";
import WalletPageComponent from "./pages/Wallet";
import MarketPage from "./pages/Market";
import TransactionsPage from "./pages/Transactions";
import TradesPage from "./pages/Trades";
import SettingsPage from "./pages/Settings";
import ProfilePage from "./pages/Profile";
import ReferralPage from "./pages/Referral";
import CopyTradingPage from "./pages/CopyTrading";
import TournamentsPage from "./pages/Tournaments";

function createRouteComponent(route: RouteKey) {
  const RouteComponent: React.FC = () => {
    const loadedModule = getLoadedRouteModule(route);

    if (loadedModule) {
      const Page = loadedModule.default;
      return <Page />;
    }

    throw loadRouteModule(route);
  };

  RouteComponent.displayName = `RouteComponent(${route})`;
  return RouteComponent;
}

// Route chunks are still split, but preloaded chunks render synchronously to avoid Suspense blink on navigation.
const Login = createRouteComponent("/login");
const Signup = createRouteComponent("/signup");
const ForgotPassword = createRouteComponent("/forgot-password");
const ResetPassword = createRouteComponent("/reset-password");
const AdminLogin = createRouteComponent("/admin/login");
// Desktop sidebar destinations are loaded eagerly so sidebar clicks never suspend the whole UI.
const Dashboard = DashboardPage;
const Trading = TradingPage;
const WalletPage = WalletPageComponent;
const Market = MarketPage;
const Analytics = createRouteComponent("/analytics");
const Top = createRouteComponent("/top");
const Signals = createRouteComponent("/signals");
const Transactions = TransactionsPage;
const Trades = TradesPage;
const Settings = SettingsPage;
const Security = createRouteComponent("/security");
const Profile = ProfilePage;
const SupportTickets = createRouteComponent("/support");
const KYCSubmission = createRouteComponent("/kyc");
const Referral = ReferralPage;
const PaymentSuccess = createRouteComponent("/payment/success");
const PaymentCancel = createRouteComponent("/payment/cancel");
const CryptoPaymentStatus = createRouteComponent("/crypto-status");
const NotFound = createRouteComponent("/not-found");
const CopyTrading = CopyTradingPage;
const CopySignals = createRouteComponent("/copy-signals");
const Tournaments = TournamentsPage;
const TournamentDetail = createRouteComponent("/tournament-detail");
const TournamentTrading = createRouteComponent("/tournament-trading");
const About = createRouteComponent("/about");
const Contact = createRouteComponent("/contact");
const Blog = createRouteComponent("/blog");
const BlogArticle = createRouteComponent("/blog-article");
const NewsArticle = createRouteComponent("/news-article");
const Terms = createRouteComponent("/terms");
const PrivacyPolicy = createRouteComponent("/privacy");
const AdminDashboard = createRouteComponent("/admin");
const AdminUsers = createRouteComponent("/admin/users");
const AdminMarkets = createRouteComponent("/admin/markets");
const AdminTrades = createRouteComponent("/admin/trades");
const AdminDeposits = createRouteComponent("/admin/deposits");
const AdminWithdrawals = createRouteComponent("/admin/withdrawals");
const AdminSettings = createRouteComponent("/admin/settings");
const AdminFeatures = createRouteComponent("/admin/features");
const AdminSignals = createRouteComponent("/admin/signals");
const AdminLeaderboard = createRouteComponent("/admin/leaderboard");
const AdminPaymentSettings = createRouteComponent("/admin/payment-settings");
const AdminSupportTickets = createRouteComponent("/admin/support");
const AdminKYC = createRouteComponent("/admin/kyc");
const AdminNotifications = createRouteComponent("/admin/notifications");
const AdminReferral = createRouteComponent("/admin/referral");
const AdminCopyTrading = createRouteComponent("/admin/copy-trading");
const AdminCopySignals = createRouteComponent("/admin/copy-signals");
const AdminOTCSettings = createRouteComponent("/admin/otc");
const AdminTestimonials = createRouteComponent("/admin/testimonials");
const AdminTournaments = createRouteComponent("/admin/tournaments");
const AdminEmailSettings = createRouteComponent("/admin/email-settings");


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes — fewer refetches, still fresh
      gcTime: 1000 * 60 * 15, // 15 minutes cache retention
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: "always",
      retry: 1,
      networkMode: "offlineFirst",
    },
    mutations: {
      retry: 0,
      networkMode: "offlineFirst",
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
  useBranding();

  React.useEffect(() => {
    return preloadInteractiveRoutes(pathname);
  }, [pathname]);

  React.useEffect(() => {
    const handleLinkIntent = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      void preloadSameOriginLink(anchor.href);
    };

    // Only preload on intent. Do not intercept clicks — React Router Link must navigate immediately.
    const passiveCapture = { capture: true, passive: true };
    document.addEventListener("pointerdown", handleLinkIntent, passiveCapture);
    document.addEventListener("touchstart", handleLinkIntent, passiveCapture);
    document.addEventListener("focusin", handleLinkIntent, true);

    return () => {
      document.removeEventListener("pointerdown", handleLinkIntent, passiveCapture);
      document.removeEventListener("touchstart", handleLinkIntent, passiveCapture);
      document.removeEventListener("focusin", handleLinkIntent, true);
    };
  }, []);

  return <>{children}</>;
}

const userShellPrefixes = [
  "/dashboard",
  "/trading",
  "/wallet",
  "/market",
  "/analytics",
  "/top",
  "/leaderboard",
  "/signals",
  "/transactions",
  "/trades",
  "/history",
  "/profile",
  "/settings",
  "/security",
  "/support",
  "/support-tickets",
  "/kyc",
  "/referral",
  "/help",
  "/copy-trading",
  "/copy-signals",
  "/tournaments",
  "/tournament",
  "/crypto-status",
  "/crypto-payment-status",
];

function UserAppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => {
    try {
      return localStorage.getItem("bitoria_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  React.useEffect(() => {
    try {
      localStorage.setItem("bitoria_sidebar_collapsed", String(sidebarCollapsed));
    } catch {
      // Ignore storage failures in private webviews.
    }
  }, [sidebarCollapsed]);

  const shouldUseShell =
    isAuthenticated &&
    !isAdmin &&
    !pathname.startsWith("/admin") &&
    userShellPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (!shouldUseShell) {
    return <>{children}</>;
  }

  return (
    <PersistentSidebarProvider>
      <AppSidebar
        persistent
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((current) => !current)}
      />
      <main
        className={`persistent-user-shell min-h-screen transition-[margin-left] duration-200 ${
          sidebarCollapsed ? "lg:ml-14" : "lg:ml-60"
        }`}
      >
        {children}
      </main>
    </PersistentSidebarProvider>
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
              <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <BrandingWrapper>
                  <ImpersonationBanner />
                  <TelegramAuthGate>
                    <BlockedAccountGuard>
                    <UserAppShell>
                    <Suspense fallback={<PageLoader />}>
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
                    </Suspense>
                    </UserAppShell>
                    </BlockedAccountGuard>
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
