import { useEffect, useState } from "react";
import type { TelegramWebApp } from "@/types/telegram";

/**
 * Access the Telegram WebApp SDK. Returns null when the app is not running
 * inside a Telegram client.
 */
export function useTelegram() {
  const [tg, setTg] = useState<TelegramWebApp | null>(() => {
    if (typeof window === "undefined") return null;
    return window.Telegram?.WebApp ?? null;
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      setReady(true);
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const activate = (webApp: TelegramWebApp) => {
      try {
        webApp.ready();
        webApp.expand();
      } catch {
        // SDK may not be fully initialised yet — safe to ignore.
      }
      if (!cancelled) {
        setTg(webApp);
        setReady(true);
      }
    };

    const existing = window.Telegram?.WebApp;
    if (existing) {
      activate(existing);
      return () => {
        cancelled = true;
      };
    }

    const interval = window.setInterval(() => {
      attempts += 1;
      const webApp = window.Telegram?.WebApp;
      if (webApp) {
        window.clearInterval(interval);
        activate(webApp);
        return;
      }

      if (attempts >= 30) {
        window.clearInterval(interval);
        if (!cancelled) setReady(true);
      }
    }, 50);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const isTelegram = !!tg && !!tg.initData;

  return {
    tg,
    ready,
    isTelegram,
    user: tg?.initDataUnsafe?.user ?? null,
    initData: tg?.initData ?? "",
    colorScheme: tg?.colorScheme ?? "dark",
    themeParams: tg?.themeParams ?? {},
  };
}
