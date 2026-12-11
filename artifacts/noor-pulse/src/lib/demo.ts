import { adaptRules, estimate, generatePlan } from "./rules";
import { isoDate } from "./ramadan";
import { periodPlan } from "./period";
import type { CheckIn, DocNote, MealLog, Profile, Reading } from "./types";
import type { State } from "@/components/store";

/** Sample account for judges / first-time visitors: nine days of history so every chart and card has something to show. No AI calls. */
export function demoState(base: Pick<State, "locale" | "theme" | "city">): Partial<State> {
  const profile: Profile = {
    age: 29, sex: "female", heightCm: 163, weightKg: 60, activity: "light", goal: "maintain", diet: "any",
    allergies: [], conditions: ["hypertension"], clinicianStatus: "not_yet", clinicianNotes: "",
    mealsPerDay: 3, sleepHours: 7, usualWater: 6, typicalDay: "",
  };
  const DONE = 9; // history days; today is day 10
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - DONE);
  let plan = generatePlan(profile);
  const period = [5, 6, 7];
  const pm = periodPlan(profile);

  const meals: MealLog[] = [];
  let n = 0;
  const log = (day: number, mealType: MealLog["mealType"], items: MealLog["items"]) =>
    meals.push({ id: `demo-${++n}`, day, mealType, items, text: "Sample entry", confidence: "high", confirmed: true });
  for (let d = 1; d <= DONE; d++) {
    const pd = plan[d - 1];
    if (period.includes(d)) {
      log(d, "breakfast", pm.breakfast[0] ?? []); log(d, "lunch", pm.lunch[0] ?? []); log(d, "dinner", pm.dinner[d % 2] ?? pm.dinner[0] ?? []);
      continue;
    }
    if (d !== 4) log(d, "sehri", pd.sehri[0]); // one missed Sehri for the check-in rules to notice
    log(d, "iftar", pd.iftar[d % 2 === 0 ? 1 : 0] ?? pd.iftar[0]);
  }

  const energy = [3, 4, 3, 2, 2, 3, 4, 2, 2], appetite = [3, 3, 4, 3, 2, 3, 3, 3, 2], sleep = [6, 7, 7, 5.5, 6, 7, 8, 5, 5], glasses = [6, 8, 7, 5, 6, 8, 9, 5, 4];
  const checkins: CheckIn[] = Array.from({ length: DONE }, (_, i) => ({
    day: i + 1, energy: energy[i], appetite: appetite[i], sleep: sleep[i], glasses: glasses[i],
    symptoms: i === 3 ? "A little tired after a short night" : "", missedSehri: i === 3,
  }));

  const hydration: State["hydration"] = {};
  for (let d = 1; d <= DONE; d++) hydration[d] = [true, d % 3 !== 0, d % 2 === 0 || d > 6, d > 4];
  hydration[DONE + 1] = [true, false, false, false];

  const bp = [[128, 82], [126, 80], [131, 84], [124, 79]];
  const readings: Reading[] = [2, 4, 6, 8].map((day, i) => ({ id: `demo-bp-${i}`, day, type: "bp", value: bp[i][0], value2: bp[i][1], unit: "mmHg", context: i % 2 ? "after Sehri" : "before Iftar", ts: start.getTime() + day * 86400000 }));

  // Let the real rules react to the demo check-ins, so tomorrow's "why" cards are genuine.
  const res = adaptRules(DONE, checkins);
  plan = plan.map((d) => d.day === DONE + 1 ? { ...d, scale: { ...d.scale, ...res.scale }, adjustments: res.adjustments } : d);

  const docs: DocNote[] = [{
    id: "demo-doc", ts: Date.now() - 86400000, kind: "prescription", title: "Sample prescription (demo)",
    items: [{ name: "Tab. Amlodipine 5 mg", written: "1 tab once daily in the morning", purpose: "Used to treat high blood pressure." }],
    notes: ["Review after 1 month.", "Avoid excess salt."],
    questions: ["How should I time this medicine during Ramadan if I am fasting?", "What signs should make me stop fasting and call you?"],
  }];

  return {
    locale: base.locale, theme: base.theme, city: base.city,
    profile, estimate: estimate(profile), plan, summary: "", day: DONE + 1, startDate: isoDate(start),
    meals, checkins, readings, hydration, notify: false, period, periodMeals: {}, docs, grocery: [], pantry: [],
  };
}
