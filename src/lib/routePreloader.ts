import type { ComponentType } from "react";

type PageModule = { default: ComponentType<unknown> };

const routeLoaders = {
  "/login": () => import("@/pages/auth/Login"),
  "/signup": () => import("@/pages/auth/Signup"),
  "/forgot-password": () => import("@/pages/auth/ForgotPassword"),
  "/reset-password": () => import("@/pages/auth/ResetPassword"),
  "/admin/login": () => import("@/pages/auth/AdminLogin"),
  "/dashboard": () => import("@/pages/Dashboard"),
  "/trading": () => import("@/pages/Trading"),
  "/demo": () => import("@/pages/Trading"),
  "/wallet": () => import("@/pages/Wallet"),
  "/market": () => import("@/pages/Market"),
  "/analytics": () => import("@/pages/Analytics"),
  "/top": () => import("@/pages/Top"),
  "/signals": () => import("@/pages/Signals"),
  "/transactions": () => import("@/pages/Transactions"),
  "/trades": () => import("@/pages/Trades"),
  "/profile": () => import("@/pages/Profile"),
  "/settings": () => import("@/pages/Settings"),
  "/security": () => import("@/pages/Security"),
  "/support": () => import("@/pages/SupportTickets"),
  "/kyc": () => import("@/pages/KYCSubmission"),
  "/referral": () => import("@/pages/Referral"),
  "/payment/success": () => import("@/pages/PaymentSuccess"),
  "/payment/cancel": () => import("@/pages/PaymentCancel"),
  "/crypto-status": () => import("@/pages/CryptoPaymentStatus"),
  "/copy-trading": () => import("@/pages/CopyTrading"),
  "/copy-signals": () => import("@/pages/CopySignals"),
  "/tournaments": () => import("@/pages/Tournaments"),
  "/tournament-detail": () => import("@/pages/TournamentDetail"),
  "/tournament-trading": () => import("@/pages/TournamentTrading"),
  "/about": () => import("@/pages/About"),
  "/contact": () => import("@/pages/Contact"),
  "/blog": () => import("@/pages/Blog"),
  "/blog-article": () => import("@/pages/BlogArticle"),
  "/news-article": () => import("@/pages/NewsArticle"),
  "/terms": () => import("@/pages/Terms"),
  "/privacy": () => import("@/pages/PrivacyPolicy"),
  "/not-found": () => import("@/pages/NotFound"),
  "/admin": () => import("@/pages/admin/AdminDashboard"),
  "/admin/users": () => import("@/pages/admin/AdminUsers"),
  "/admin/markets": () => import("@/pages/admin/AdminMarkets"),
  "/admin/trades": () => import("@/pages/admin/AdminTrades"),
  "/admin/deposits": () => import("@/pages/admin/AdminDeposits"),
  "/admin/withdrawals": () => import("@/pages/admin/AdminWithdrawals"),
  "/admin/settings": () => import("@/pages/admin/AdminSettings"),
  "/admin/features": () => import("@/pages/admin/AdminFeatures"),
  "/admin/signals": () => import("@/pages/admin/AdminSignals"),
  "/admin/leaderboard": () => import("@/pages/admin/AdminLeaderboard"),
  "/admin/payment-settings": () => import("@/pages/admin/AdminPaymentSettings"),
  "/admin/support": () => import("@/pages/admin/AdminSupportTickets"),
  "/admin/kyc": () => import("@/pages/admin/AdminKYC"),
  "/admin/notifications": () => import("@/pages/admin/AdminNotifications"),
  "/admin/referral": () => import("@/pages/admin/AdminReferral"),
  "/admin/copy-trading": () => import("@/pages/admin/AdminCopyTrading"),
  "/admin/copy-signals": () => import("@/pages/admin/AdminCopySignals"),
  "/admin/otc": () => import("@/pages/admin/AdminOTCSettings"),
  "/admin/testimonials": () => import("@/pages/admin/AdminTestimonials"),
  "/admin/tournaments": () => import("@/pages/admin/AdminTournaments"),
  "/admin/email-settings": () => import("@/pages/admin/AdminEmailSettings"),
} as const;

export type RouteKey = keyof typeof routeLoaders;

const routeAliases: Record<string, RouteKey> = {
  "/history": "/trades",
  "/leaderboard": "/top",
  "/support-tickets": "/support",
  "/help": "/settings",
  "/more": "/settings",
  "/crypto-payment-status": "/crypto-status",
  "/admin/payments": "/admin/payment-settings",
  "/admin/blinkpay": "/admin/payment-settings",
  "/admin/blinkpay-settings": "/admin/payment-settings",
};

const userPriorityRoutes: RouteKey[] = [
  "/dashboard",
  "/trading",
  "/wallet",
  "/profile",
  "/trades",
  "/transactions",
  "/market",
  "/settings",
  "/support",
  "/copy-trading",
  "/referral",
  "/top",
  "/signals",
  "/security",
  "/kyc",
  "/tournaments",
  "/copy-signals",
];

const adminPriorityRoutes: RouteKey[] = [
  "/admin",
  "/admin/users",
  "/admin/kyc",
  "/admin/deposits",
  "/admin/withdrawals",
  "/admin/payment-settings",
  "/admin/markets",
  "/admin/trades",
  "/admin/support",
  "/admin/settings",
  "/admin/features",
  "/admin/signals",
  "/admin/notifications",
  "/admin/copy-trading",
  "/admin/copy-signals",
  "/admin/tournaments",
  "/admin/otc",
];

const loadedRoutes = new Map<RouteKey, Promise<PageModule>>();
const resolvedRoutes = new Map<RouteKey, PageModule>();
let preloadSequenceId = 0;
let preloadTimeout: number | undefined;

function normalizePath(path: string) {
  const cleanPath = path.split(/[?#]/)[0] || "/";
  if (cleanPath.length > 1 && cleanPath.endsWith("/")) {
    return cleanPath.slice(0, -1);
  }
  return cleanPath;
}

function resolveRouteKey(path: string): RouteKey | undefined {
  const pathname = normalizePath(path);
  if (pathname in routeAliases) return routeAliases[pathname];
  if (pathname in routeLoaders) return pathname as RouteKey;
  if (pathname.startsWith("/blog/news/")) return "/news-article";
  if (pathname.startsWith("/blog/")) return "/blog-article";
  if (pathname.startsWith("/tournament/") && pathname.endsWith("/trade")) return "/tournament-trading";
  if (pathname.startsWith("/tournament/")) return "/tournament-detail";
  return undefined;
}

export function loadRouteModule(route: RouteKey) {
  const resolved = resolvedRoutes.get(route);
  if (resolved) return Promise.resolve(resolved);

  const existing = loadedRoutes.get(route);
  if (existing) return existing;

  const loader = routeLoaders[route];
  const promise = loader()
    .then((module) => {
      const pageModule = module as PageModule;
      resolvedRoutes.set(route, pageModule);
      return pageModule;
    })
    .catch((error) => {
      loadedRoutes.delete(route);
      resolvedRoutes.delete(route);
      throw error;
    });

  loadedRoutes.set(route, promise);
  return promise;
}

export function getLoadedRouteModule(route: RouteKey) {
  return resolvedRoutes.get(route);
}

export function isRouteModuleLoaded(path: string) {
  const route = resolveRouteKey(path);
  return route ? resolvedRoutes.has(route) : false;
}

export function preloadRoute(path: string) {
  const route = resolveRouteKey(path);
  if (!route) return undefined;
  return loadRouteModule(route);
}

function runWhenIdle(callback: () => void, timeout = 900) {
  if (typeof window === "undefined") return undefined;

  if ("requestIdleCallback" in window) {
    const idleHandle = window.requestIdleCallback(callback, { timeout });
    return () => window.cancelIdleCallback(idleHandle);
  }

  const timeoutHandle = globalThis.setTimeout(callback, timeout);
  return () => globalThis.clearTimeout(timeoutHandle);
}

function scheduleSequentialPreload(routes: RouteKey[], delay: number) {
  if (typeof window === "undefined") return () => undefined;

  preloadSequenceId += 1;
  const sequenceId = preloadSequenceId;
  const queue = routes.filter((route, index, list) => (
    list.indexOf(route) === index && !loadedRoutes.has(route)
  ));

  const runNext = () => {
    if (sequenceId !== preloadSequenceId) return;
    const route = queue.shift();
    if (!route) return;

    void loadRouteModule(route);

    if (queue.length > 0) {
      preloadTimeout = window.setTimeout(() => {
        runWhenIdle(runNext, 700);
      }, delay);
    }
  };

  const cancelIdle = runWhenIdle(runNext, 700);

  return () => {
    if (preloadTimeout) window.clearTimeout(preloadTimeout);
    cancelIdle?.();
  };
}

export function preloadInteractiveRoutes(currentPath?: string) {
  const pathname = currentPath ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const currentRoute = resolveRouteKey(pathname);
  const isAdminPath = normalizePath(pathname).startsWith("/admin");
  // Only preload routes the user is likely to visit next — never cross-context.
  const priorityRoutes = isAdminPath ? adminPriorityRoutes : userPriorityRoutes;

  const orderedRoutes = priorityRoutes.filter((route) => route !== currentRoute);

  return scheduleSequentialPreload(orderedRoutes, isAdminPath ? 400 : 320);
}

export function preloadSameOriginLink(href: string) {
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return undefined;
    return preloadRoute(url.pathname);
  } catch {
    return undefined;
  }
}