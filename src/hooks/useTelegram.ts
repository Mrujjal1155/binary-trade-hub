import { useEffect, useMemo, useState } from "react";
import type { TelegramWebApp } from "@/types/telegram";

/**
 * Access the Telegram WebApp SDK. Returns null when the app is not running
 * inside a Telegram client.
 */
export function useTelegram() {
  const [ready, setReady] = useState(false);

  const tg: TelegramWebApp | null = useMemo(() => {
    if (typeof window === "undefined") return null;
    return window.Telegram?.WebApp ?? null;
  }, []);

  useEffect(() => {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
    } catch {
      // SDK may not be fully initialised yet — safe to ignore.
    }
    setReady(true);
  }, [tg]);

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
