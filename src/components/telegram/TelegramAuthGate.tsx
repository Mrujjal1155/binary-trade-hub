import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTelegram } from "@/hooks/useTelegram";

/**
 * When the app is opened inside Telegram, exchange tg.initData for a Supabase
 * session and route the user straight into the trading screen.
 */

// Module-level dedupe: ensure the Telegram auth request runs only once per
// initData, even across StrictMode double-mounts or re-renders.
const telegramAuthInflight = new Map<string, Promise<{ access_token?: string; refresh_token?: string; token_hash?: string; email?: string }>>();

const MAX_AUTH_RETRIES = 3;
const INITIAL_BACKOFF_MS = 800;
// 4xx responses (except 408/429) are not retried — they indicate bad initData.
const isRetriableStatus = (status: number) => status === 408 || status === 429 || status >= 500;

// Persist a fingerprint of the last successfully-authenticated initData so a
// page refresh / re-open inside Telegram skips the edge-function round-trip
// when the existing Supabase session is still valid.
const TG_AUTH_CACHE_KEY = "tg_auth_initdata_fp";
function supportsTelegramVersion(current: string | undefined, minimum: string) {
  if (!current) return false;
  const currentParts = current.split(".").map((part) => Number(part) || 0);
  const minimumParts = minimum.split(".").map((part) => Number(part) || 0);
  const length = Math.max(currentParts.length, minimumParts.length);
  for (let index = 0; index < length; index += 1) {
    const currentValue = currentParts[index] ?? 0;
    const minimumValue = minimumParts[index] ?? 0;
    if (currentValue > minimumValue) return true;
    if (currentValue < minimumValue) return false;
  }
  return true;
}
async function fingerprintInitData(initData: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(initData));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return initData;
  }
}
function readCachedFp(): string | null {
  try { return localStorage.getItem(TG_AUTH_CACHE_KEY); } catch { return null; }
}
function writeCachedFp(fp: string) {
  try { localStorage.setItem(TG_AUTH_CACHE_KEY, fp); } catch { /* ignore */ }
}
function clearCachedFp() {
  try { localStorage.removeItem(TG_AUTH_CACHE_KEY); } catch { /* ignore */ }
}


async function fetchTelegramAuthOnce(initData: string) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/telegram-auth`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ initData }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error(data?.error || `Telegram sign-in failed (${res.status})`) as Error & { status?: number; retriable?: boolean };
      err.status = res.status;
      err.retriable = isRetriableStatus(res.status);
      throw err;
    }
    return data;
  } finally {
    window.clearTimeout(timeout);
  }
}

function requestTelegramAuth(initData: string) {
  const existing = telegramAuthInflight.get(initData);
  if (existing) return existing;
  const promise = (async () => {
    let lastErr: unknown;
    for (let attempt = 0; attempt < MAX_AUTH_RETRIES; attempt++) {
      try {
        return await fetchTelegramAuthOnce(initData);
      } catch (e) {
        lastErr = e;
        const err = e as { name?: string; retriable?: boolean; status?: number };
        const isNetwork = err?.name === "AbortError" || err?.name === "TypeError";
        const retriable = isNetwork || err?.retriable === true;
        if (!retriable || attempt === MAX_AUTH_RETRIES - 1) break;
        const delay = INITIAL_BACKOFF_MS * 2 ** attempt;
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("Telegram sign-in failed");
  })();
  telegramAuthInflight.set(initData, promise);
  promise.catch(() => telegramAuthInflight.delete(initData));
  return promise;
}
export default function TelegramAuthGate({ children }: { children: React.ReactNode }) {
  const { tg, ready, isTelegram, initData, themeParams } = useTelegram();
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<"idle" | "checking" | "signing-in" | "ready">("idle");
  const triedInitDataRef = useRef<string | null>(null);

  const isPotentialTelegramLaunch = typeof window !== "undefined" && (
    window.location.hash.includes("tgWebAppData") ||
    window.location.search.includes("tgWebAppData")
  );

  // Apply Telegram theme colors to CSS variables so the UI matches the client.
  useEffect(() => {
    if (!isTelegram || !themeParams) return;
    const root = document.documentElement;
    if (themeParams.bg_color) root.style.setProperty("--tg-bg", themeParams.bg_color);
    if (themeParams.text_color) root.style.setProperty("--tg-text", themeParams.text_color);
    if (themeParams.button_color) root.style.setProperty("--tg-button", themeParams.button_color);
    root.setAttribute("data-telegram", "true");
  }, [isTelegram, themeParams]);

  useEffect(() => {
    if (!ready) return;
    if (!isTelegram) {
      setAuthStatus("ready");
      return;
    }
    if (!initData) {
      setError("Telegram launch data is missing");
      return;
    }
    if (triedInitDataRef.current === initData) return;
    triedInitDataRef.current = initData;

    let cancelled = false;
    (async () => {
      let completed = false;
      try {
        setError(null);
        setAuthStatus("checking");
        const currentFp = await fingerprintInitData(initData);
        const cachedFp = readCachedFp();
        const { data: existing } = await supabase.auth.getSession();
        if (existing.session) {
          // Already signed in — refresh skips edge-function call entirely.
          if (cachedFp !== currentFp) writeCachedFp(currentFp);
          if (location.pathname === "/" || location.pathname === "/login") {
            navigate("/trading", { replace: true });
          }
          completed = true;
          setAuthStatus("ready");
          return;
        }

        // No session but cache says we authenticated this initData before —
        // stale cache, clear it before re-running sign-in.
        if (cachedFp === currentFp) clearCachedFp();

        setAuthStatus("signing-in");

        const data = await requestTelegramAuth(initData);
        if (cancelled) return;
        if (data?.access_token && data?.refresh_token) {
          const { data: sessionData, error: sessionErr } = await supabase.auth.setSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token,
          });
          if (sessionErr) throw sessionErr;
          if (!sessionData.session) throw new Error("Telegram session was not created");
        } else {
          if (!data?.token_hash || !data?.email) throw new Error("Invalid auth response");

          const { error: verifyErr } = await supabase.auth.verifyOtp({
            type: "magiclink",
            token_hash: data.token_hash,
          });
          if (verifyErr) throw verifyErr;
        }

        await supabase.auth.getSession();
        if (cancelled) return;
        writeCachedFp(currentFp);
        completed = true;
        setAuthStatus("ready");
        navigate("/trading", { replace: true });

      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Telegram sign-in failed");
          triedInitDataRef.current = null;
        }
      } finally {
        if (!cancelled && completed) {
          setAuthStatus("ready");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, isTelegram, initData, navigate, location.pathname]);

  // Wire Telegram BackButton to router back navigation.
  useEffect(() => {
    if (!tg || !supportsTelegramVersion(tg.version, "6.1")) return;
    const onBack = () => navigate(-1);
    const isHome = location.pathname === "/" || location.pathname === "/trading";
    if (isHome) {
      try { tg.BackButton.hide(); } catch { /* ignore unsupported clients */ }
    }
    else {
      try {
        tg.BackButton.show();
        tg.BackButton.onClick(onBack);
      } catch { /* ignore unsupported clients */ }
    }
    return () => {
      try { tg.BackButton.offClick(onBack); } catch { /* ignore */ }
    };
  }, [tg, location.pathname, navigate]);

  const shouldHoldTelegramScreen = !error && (
    (!ready && isPotentialTelegramLaunch) ||
    (isTelegram && (authStatus !== "ready" || isLoading || !isAuthenticated))
  );

  if (shouldHoldTelegramScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Signing you in with Telegram…</p>
      </div>
    );
  }

  if (isTelegram && error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3 p-6 text-center">
        <p className="text-destructive font-semibold">Telegram sign-in failed</p>
        <p className="text-xs text-muted-foreground max-w-sm">{error}</p>
      </div>
    );
  }

  return <>{children}</>;
}
