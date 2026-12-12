"use client";
import { useCallback, useEffect, useState } from "react";
import type { TFn } from "@/lib/i18n";
import type { PeriodMeals } from "@/lib/period";
import type { CheckIn, DocNote, Estimate, MealLog, PlanDay, Profile, Reading } from "@/lib/types";

export type AskEntry = { id: string; ts: number; day: number; q: string; a: string; status: "applied" | "pending" | "info" | "dismissed" };

export type State = {
  locale: "en" | "ur";
  theme: "light" | "dark";
  textSize: "normal" | "large" | "xlarge";
  profile: Profile | null;
  estimate: Estimate | null;
  plan: PlanDay[];
  summary: string;
  day: number;
  meals: MealLog[];
  checkins: CheckIn[];
  readings: Reading[];
  hydration: Record<number, boolean[]>;
  city: string; // for Sehri / Iftar times
  notify: boolean; // hydration reminders on
  period: number[]; // Ramadan days marked as period days (private, women only)
  periodMeals: Record<number, PeriodMeals>; // per-day period meals the user changed through Ask Noor
  grocery: string[]; // grocery items already bought (ticked)
  pantry: string[]; // grocery items the user already has at home
  household: number; // how many people the grocery list is for (1-12)
  budget: number | null; // optional weekly grocery budget in rupees
  askHistory: AskEntry[]; // Ask Noor chat history (newest last, capped)
  docs: DocNote[]; // plain-language notes from documents the user uploaded (text only; the image is never stored)
  startDate: string | null; // calendar date of Ramadan Day 1 (yyyy-mm-dd); the app advances days from it
};

export const EMPTY: State = { locale: "en", theme: "light", textSize: "normal", profile: null, estimate: null, plan: [], summary: "", day: 1, meals: [], checkins: [], readings: [], hydration: {}, city: "karachi", notify: false, period: [], periodMeals: {}, docs: [], grocery: [], pantry: [], askHistory: [], budget: null, household: 1, startDate: null };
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
      document.documentElement.setAttribute("data-text", s.textSize ?? "normal");
      document.documentElement.lang = s.locale;
      document.documentElement.dir = s.locale === "ur" ? "rtl" : "ltr";
    }
  }, [s, ready]);
  const update = useCallback((fn: Partial<State> | ((s: State) => Partial<State>)) => setS((p) => ({ ...p, ...(typeof fn === "function" ? fn(p) : fn) })), []);
  // Wipes health data but keeps display preferences (theme, language) so signing out never flips the look.
  const reset = useCallback(() => { try { localStorage.removeItem(KEY); } catch {} setS((p) => ({ ...EMPTY, theme: p.theme, textSize: p.textSize, locale: p.locale, city: p.city })); }, []);
  const replace = useCallback((next: Partial<State>) => setS({ ...EMPTY, ...next }), []);
  return { s, update, reset, replace, ready };
}

export type Ctx = { s: State; update: ReturnType<typeof useStore>["update"]; t: TFn; go: (screen: string) => void };

export { makeT } from "@/lib/i18n";
