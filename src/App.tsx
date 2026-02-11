import React, { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { DemoModeProvider } from "@/contexts/DemoModeContext";
import { TradingProvider } from "@/contexts/TradingContext";
import { ThemeProvider } from "next-themes";
import { useBranding } from "@/hooks/useBranding";

// Pages
import Index from "./pages/Index";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import AdminLogin from "./pages/auth/AdminLogin";
import Dashboard from "./pages/Dashboard";
import Trading from "./pages/Trading";
import WalletPage from "./pages/Wallet";
import Market from "./pages/Market";
import Analytics from "./pages/Analytics";
import Top from "./pages/Top";
import Signals from "./pages/Signals";
import Transactions from "./pages/Transactions";
import Trades from "./pages/Trades";
import Settings from "./pages/Settings";
import Security from "./pages/Security";
import Profile from "./pages/Profile";
import SupportTickets from "./pages/SupportTickets";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminMarkets from "./pages/admin/AdminMarkets";
import AdminTrades from "./pages/admin/AdminTrades";
import AdminDeposits from "./pages/admin/AdminDeposits";
import AdminWithdrawals from "./pages/admin/AdminWithdrawals";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminFeatures from "./pages/admin/AdminFeatures";
import AdminSignals from "./pages/admin/AdminSignals";
import AdminLeaderboard from "./pages/admin/AdminLeaderboard";
import AdminPaymentSettings from "./pages/admin/AdminPaymentSettings";
import AdminSupportTickets from "./pages/admin/AdminSupportTickets";
import AdminKYC from "./pages/admin/AdminKYC";
import AdminNotifications from "./pages/admin/AdminNotifications";
import KYCSubmission from "./pages/KYCSubmission";
import Referral from "./pages/Referral";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentCancel from "./pages/PaymentCancel";
import CryptoPaymentStatus from "./pages/CryptoPaymentStatus";
import NotFound from "./pages/NotFound";
import AdminReferral from "./pages/admin/AdminReferral";
import AdminCopyTrading from "./pages/admin/AdminCopyTrading";
import AdminOTCSettings from "./pages/admin/AdminOTCSettings";
import AdminTestimonials from "./pages/admin/AdminTestimonials";
import AdminTournaments from "./pages/admin/AdminTournaments";
import AdminMuliWalletPaySettings from "./pages/admin/AdminMuliWalletPaySettings";
import CopyTrading from "./pages/CopyTrading";
import Tournaments from "./pages/Tournaments";
import TournamentDetail from "./pages/TournamentDetail";
import TournamentTrading from "./pages/TournamentTrading";

const queryClient = new QueryClient();

// Wrapper component to apply branding
function BrandingWrapper({ children }: { children: React.ReactNode }) {
  useBranding(); // This will apply branding to document
  return <>{children}</>;
}

function App() {
  return (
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
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Index />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password" element={<ResetPassword />} />
                    <Route path="/demo" element={<Trading />} />
                    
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
                    <Route path="/tournaments" element={<Tournaments />} />
                    <Route path="/tournament/:id" element={<TournamentDetail />} />
                    <Route path="/tournament/:id/trade" element={<TournamentTrading />} />
                    <Route path="/more" element={<Settings />} />
                    
                    {/* Payment Routes */}
                    <Route path="/payment/success" element={<PaymentSuccess />} />
                    <Route path="/payment/cancel" element={<PaymentCancel />} />
                    <Route path="/crypto-status" element={<CryptoPaymentStatus />} />
                    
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
                    <Route path="/admin/tournaments" element={<AdminTournaments />} />
                    <Route path="/admin/otc" element={<AdminOTCSettings />} />
                    <Route path="/admin/testimonials" element={<AdminTestimonials />} />
                    <Route path="/admin/payments" element={<AdminPaymentSettings />} />
                    <Route path="/admin/payment-settings" element={<AdminPaymentSettings />} />
                    <Route path="/admin/muliwalletpay" element={<AdminMuliWalletPaySettings />} />
                    <Route path="/admin/muliwalletpay-settings" element={<AdminMuliWalletPaySettings />} />
                    <Route path="/admin/settings" element={<AdminSettings />} />
                    
                    {/* Catch-all */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </BrandingWrapper>
              </BrowserRouter>
            </TooltipProvider>
          </TradingProvider>
          </DemoModeProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
