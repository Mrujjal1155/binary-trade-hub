import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTelegram } from "@/hooks/useTelegram";

/**
 * When the app is opened inside Telegram, exchange tg.initData for a Supabase
 * session and route the user straight into the trading screen.
 */
export default function TelegramAuthGate({ children }: { children: React.ReactNode }) {
  const { tg, isTelegram, initData, themeParams } = useTelegram();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const triedRef = useRef(false);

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
    if (!isTelegram || triedRef.current) return;
    triedRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const { data: existing } = await supabase.auth.getSession();
        if (existing.session) {
          // Already signed in — just route to trading on first load.
          if (location.pathname === "/" || location.pathname === "/login") {
            navigate("/trading", { replace: true });
          }
          return;
        }

        setSigningIn(true);

        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 8000);
        const authResponse = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/telegram-auth`, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ initData }),
          signal: controller.signal,
        }).finally(() => window.clearTimeout(timeout));

        const data = await authResponse.json().catch(() => null);
        if (!authResponse.ok) {
          throw new Error(data?.error || "Telegram sign-in failed");
        }
        if (cancelled) return;
        if (data?.access_token && data?.refresh_token) {
          const { error: sessionErr } = await supabase.auth.setSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token,
          });
          if (sessionErr) throw sessionErr;
        } else {
          if (!data?.token_hash || !data?.email) throw new Error("Invalid auth response");

          const { error: verifyErr } = await supabase.auth.verifyOtp({
            type: "magiclink",
            token_hash: data.token_hash,
          });
          if (verifyErr) throw verifyErr;
        }

        navigate("/trading", { replace: true });
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Telegram sign-in failed");
        }
      } finally {
        if (!cancelled) setSigningIn(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isTelegram, initData, navigate, location.pathname]);

  // Wire Telegram BackButton to router back navigation.
  useEffect(() => {
    if (!tg) return;
    const onBack = () => navigate(-1);
    const isHome = location.pathname === "/" || location.pathname === "/trading";
    if (isHome) tg.BackButton.hide();
    else {
      tg.BackButton.show();
      tg.BackButton.onClick(onBack);
    }
    return () => {
      try { tg.BackButton.offClick(onBack); } catch { /* ignore */ }
    };
  }, [tg, location.pathname, navigate]);

  if (isTelegram && signingIn) {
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
