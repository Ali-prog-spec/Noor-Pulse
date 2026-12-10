"use client";
import { useCallback, useEffect, useState } from "react";
import type { CheckIn, Estimate, MealLog, PlanDay, Profile, Reading } from "@/lib/types";

export type State = {
  locale: "en" | "ur";
  theme: "light" | "dark";
  profile: Profile | null;
  estimate: Estimate | null;
  plan: PlanDay[];
  summary: string;
  day: number;
  meals: MealLog[];
  checkins: CheckIn[];
  readings: Reading[];
  hydration: Record<number, boolean[]>;
};

export const EMPTY: State = { locale: "en", theme: "light", profile: null, estimate: null, plan: [], summary: "", day: 1, meals: [], checkins: [], readings: [], hydration: {} };
const KEY = "ramadan-sync-v1";

export function useStore() {
  const [s, setS] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setS({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
      document.documentElement.setAttribute("data-theme", s.theme);
    }
  }, [s, ready]);
  const update = useCallback((fn: Partial<State> | ((s: State) => Partial<State>)) => setS((p) => ({ ...p, ...(typeof fn === "function" ? fn(p) : fn) })), []);
  const reset = useCallback(() => { try { localStorage.removeItem(KEY); } catch {} setS(EMPTY); }, []);
  const replace = useCallback((next: Partial<State>) => setS({ ...EMPTY, ...next }), []);
  return { s, update, reset, replace, ready };
}

export type Ctx = { s: State; update: ReturnType<typeof useStore>["update"]; t: (k: string) => string; go: (screen: string) => void };

const DICT: Record<string, { en: string; ur: string }> = {
  home: { en: "Today", ur: "آج" },
  log: { en: "Log meal", ur: "کھانا درج کریں" },
  checkin: { en: "Check-in", ur: "چیک اِن" },
  health: { en: "Health", ur: "صحت" },
  progress: { en: "Progress", ur: "پیش رفت" },
  settings: { en: "Settings", ur: "ترتیبات" },
  sehri: { en: "Sehri", ur: "سحری" },
  iftar: { en: "Iftar", ur: "افطار" },
  day: { en: "Day", ur: "دن" },
  energy: { en: "Energy", ur: "توانائی" },
  appetite: { en: "Appetite", ur: "بھوک" },
  sleep: { en: "Sleep (hours)", ur: "نیند (گھنٹے)" },
  hydration: { en: "Hydration slots", ur: "پانی کے اوقات" },
};
export const makeT = (locale: "en" | "ur") => (k: string) => DICT[k]?.[locale] ?? k;
