// @ts-nocheck
import { nutrition } from "./rules";
import type { CheckIn, Estimate, MealLog } from "./types";

export type Insight = { tpl: string; vars: Record<string, string | number>; tone: "good" | "watch" | "info" };
export type WeekStats = {
  week: number; from: number; to: number;
  checkins: number; mealDays: number;
  energy: number | null; appetite: number | null; sleep: number | null; glasses: number | null;
  prevEnergy: number | null; prevSleep: number | null;
  kcal: number | null; protein: number | null;
  insights: Insight[];
};

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

/** Deterministic weekly stats and plain-language insights. The AI (optional) only rewords these; it never adds facts. */
export function weeklyStats(week: number, checkins: CheckIn[], meals: MealLog[], hydration: Record<number, boolean[]>, est: Estimate, periodDays: number[] = []): WeekStats {
  const from = (week - 1) * 7 + 1, to = Math.min(30, week * 7);
  const inWeek = (d: number) => d >= from && d <= to;
  const ci = checkins.filter((c) => inWeek(c.day));
  const prev = checkins.filter((c) => c.day >= from - 7 && c.day < from);
  const confirmed = meals.filter((m) => m.confirmed && inWeek(m.day));
  const days = Array.from(new Set(confirmed.map((m) => m.day)));
  const perDay = days.map((d) => nutrition(confirmed.filter((m) => m.day === d).flatMap((m) => m.items)));
  const hydDays = Object.entries(hydration).filter(([d]) => inWeek(Number(d))).map(([, a]) => a.filter(Boolean).length);

  const energy = avg(ci.map((c) => c.energy)), appetite = avg(ci.map((c) => c.appetite)), sleep = avg(ci.map((c) => c.sleep));
  const glasses = avg(hydDays);
  const kcal = avg(perDay.map((n) => n.kcal)), protein = avg(perDay.map((n) => n.protein));
  const prevEnergy = avg(prev.map((c) => c.energy)), prevSleep = avg(prev.map((c) => c.sleep));

  const ins: Insight[] = [];
  if (energy !== null) {
    if (prevEnergy !== null && Math.abs(energy - prevEnergy) >= 0.3)
      ins.push({ tpl: energy > prevEnergy ? "Your energy averaged {e}/5, up from {p}/5 last week." : "Your energy averaged {e}/5, down from {p}/5 last week.", vars: { e: energy, p: prevEnergy }, tone: energy > prevEnergy ? "good" : "watch" });
    else ins.push({ tpl: "Your energy averaged {e}/5 this week.", vars: { e: energy }, tone: energy >= 3.5 ? "good" : "info" });
  }
  const shortSleep = ci.filter((c) => c.sleep < 6).length;
  if (ci.length && shortSleep) ins.push({ tpl: "You slept under 6 hours on {n} of {t} check-in days.", vars: { n: shortSleep, t: ci.length }, tone: "watch" });
  else if (sleep !== null && sleep >= 7) ins.push({ tpl: "You averaged {h} hours of sleep. Nicely done.", vars: { h: sleep }, tone: "good" });
  // Period days are not fasting days, so they are left out of the Sehri insights.
  const isP = (d: number) => periodDays.includes(d);
  const sehriCi = ci.filter((c) => !isP(c.day));
  const missed = sehriCi.filter((c) => c.missedSehri), ate = sehriCi.filter((c) => !c.missedSehri);
  if (missed.length) {
    const em = avg(missed.map((c) => c.energy)), ea = avg(ate.map((c) => c.energy));
    ins.push(em !== null && ea !== null && ea - em >= 0.5
      ? { tpl: "You missed Sehri on {n} days, and energy was lower on those days ({m}/5 vs {a}/5).", vars: { n: missed.length, m: em, a: ea }, tone: "watch" }
      : { tpl: "You missed Sehri on {n} days this week.", vars: { n: missed.length }, tone: "watch" });
  } else if (sehriCi.length >= 3) ins.push({ tpl: "You had Sehri every day you checked in.", vars: {}, tone: "good" });
  const pWeek = periodDays.filter(inWeek);
  if (pWeek.length) {
    ins.push({ tpl: "Period days this week: {n}. They are left out of the Sehri insights.", vars: { n: pWeek.length }, tone: "info" });
    const pe = avg(ci.filter((c) => isP(c.day)).map((c) => c.energy)), oe = avg(ci.filter((c) => !isP(c.day)).map((c) => c.energy));
    if (pe !== null && oe !== null) ins.push({ tpl: "Energy averaged {p}/5 on period days and {o}/5 on other days.", vars: { p: pe, o: oe }, tone: "info" });
  }
  if (glasses !== null) ins.push({ tpl: "You completed about {n} of 4 water reminders per day.", vars: { n: glasses }, tone: glasses >= 3 ? "good" : "watch" });
  if (kcal !== null) ins.push({ tpl: "On days you logged meals, you averaged about {k} kcal (your estimated target is {t}).", vars: { k: Math.round(kcal), t: est.target }, tone: "info" });
  if (protein !== null && protein < est.proteinLow * 0.8) ins.push({ tpl: "Protein averaged {p} g on logged days. Your range is {lo}–{hi} g, so consider adding daal, eggs, dahi or chicken.", vars: { p: Math.round(protein), lo: est.proteinLow, hi: est.proteinHigh }, tone: "watch" });
  if (ci.length > 1) {
    const best = ci.reduce((a, b) => (b.energy > a.energy ? b : a)), low = ci.reduce((a, b) => (b.energy < a.energy ? b : a));
    if (best.energy !== low.energy) ins.push({ tpl: "Best energy: day {b}. Lowest: day {l}.", vars: { b: best.day, l: low.day }, tone: "info" });
  }
  return { week, from, to, checkins: ci.length, mealDays: days.length, energy, appetite, sleep, glasses, prevEnergy, prevSleep, kcal, protein, insights: ins };
}

export const fillTpl = (tpl: string, vars: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
