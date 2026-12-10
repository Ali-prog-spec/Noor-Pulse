"use client";
import { useEffect } from "react";
import { cityById, hydrationTimes, nowMinutesPKT, timesFor } from "@/lib/prayer";
import type { TFn } from "@/lib/i18n";

export async function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function showNotice(title: string, body: string, tag: string) {
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) await reg.showNotification(title, { body, tag, icon: "/icon.svg" } as NotificationOptions);
    else new Notification(title, { body, tag });
  } catch {}
}

export async function enableReminders(): Promise<"granted" | "denied" | "unsupported"> {
  if (!(await notificationsSupported())) return "unsupported";
  try { if ("serviceWorker" in navigator) await navigator.serviceWorker.register("/sw.js"); } catch {}
  const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  return perm === "granted" ? "granted" : "denied";
}

const SLOT_MSG = [
  "Iftar was a little while ago: sip some water now.",
  "After Taraweeh: have a glass of water.",
  "Before you sleep: drink some water, then rest well.",
  "Sehri time: drink water before the fast begins.",
];

/** Schedules the next hydration reminder (tied to real Iftar / Taraweeh / Sehri times) while the app is open. */
export function useReminders(enabled: boolean, cityId: string, t: TFn) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") return;
    const city = cityById(cityId);
    let timer = 0;
    const plan = () => {
      const now = new Date();
      const cur = nowMinutesPKT(now);
      const today = hydrationTimes(timesFor(now, city)).map((h) => ({ ...h, in: h.at - cur }));
      const tomorrow = hydrationTimes(timesFor(new Date(now.getTime() + 86400000), city)).map((h) => ({ ...h, in: h.at + 1440 - cur }));
      const next = [...today, ...tomorrow].filter((h) => h.in > 0.2).sort((a, b) => a.in - b.in)[0];
      if (!next) return;
      timer = window.setTimeout(() => {
        showNotice(t("💧 Time for water"), t(SLOT_MSG[next.slot]), `hydration-${next.slot}`);
        plan();
      }, next.in * 60_000);
    };
    plan();
    return () => window.clearTimeout(timer);
  }, [enabled, cityId, t]);
}
