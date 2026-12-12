import { adaptRules, estimate, generatePlan } from "./rules";
import { isoDate } from "./ramadan";
import { periodPlan } from "./period";
import type { CheckIn, DocNote, MealLog, Profile, Reading } from "./types";
import type { AskEntry, State } from "@/components/store";

/** Sample account for judges / first-time visitors: three weeks of history so every chart and card has something to show. No AI calls. */
export function demoState(base: Pick<State, "locale" | "theme" | "city">): Partial<State> {
  const profile: Profile = {
    age: 29, sex: "female", heightCm: 163, weightKg: 60, activity: "light", goal: "maintain", diet: "any",
    allergies: [], conditions: ["hypertension"], clinicianStatus: "not_yet", clinicianNotes: "",
    mealsPerDay: 3, sleepHours: 7, usualWater: 6, typicalDay: "",
  };
  const DONE = 21; // history days; today is day 22 (the eve of night 23, so the Last ten nights card shows)
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - DONE);
  let plan = generatePlan(profile);
  const period = [5, 6, 7];
  const pm = periodPlan(profile);

  const meals: MealLog[] = [];
  let n = 0;
  const log = (day: number, mealType: MealLog["mealType"], items: MealLog["items"], text = "Sample entry") =>
    meals.push({ id: `demo-${++n}`, day, mealType, items, text, confidence: "high", confirmed: true });
  for (let d = 1; d <= DONE; d++) {
    const pd = plan[d - 1];
    if (period.includes(d)) {
      log(d, "breakfast", pm.breakfast[0] ?? []); log(d, "lunch", pm.lunch[0] ?? []); log(d, "dinner", pm.dinner[d % 2] ?? pm.dinner[0] ?? []);
      continue;
    }
    if (d !== 4) log(d, "sehri", pd.sehri[0]); // one missed Sehri for the check-in rules to notice
    log(d, "iftar", pd.iftar[d % 2 === 0 ? 1 : 0] ?? pd.iftar[0]);
  }

  // Today (day 22): a few entries as if typed, spoken or photographed, so the Log meal page isn't empty.
  log(DONE + 1, "sehri", [{ foodId: "roti", qty: 2 }, { foodId: "daal", qty: 1 }, { foodId: "dahi", qty: 1 }], "2 rotis, daal and dahi");
  log(DONE + 1, "iftar", [{ foodId: "dates", qty: 3 }, { foodId: "banana", qty: 1 }], "3 khajoor and a banana");
  log(DONE + 1, "snack", [{ foodId: "chai", qty: 1 }], "chai");

  const E0 = [3, 4, 3, 2, 2, 3, 4, 2, 2, 3, 3, 4, 3, 3, 4, 3, 3, 4, 3, 2, 2], A0 = [3, 3, 4, 3, 2, 3, 3, 3, 2, 3, 3, 3, 4, 3, 3, 3, 4, 3, 3, 3, 2], S0 = [6, 7, 7, 5.5, 6, 7, 8, 5, 5, 6, 7, 6.5, 7, 7, 6, 7, 7.5, 6, 6, 5.5, 5], G0 = [6, 8, 7, 5, 6, 8, 9, 5, 4, 6, 7, 8, 7, 8, 7, 8, 9, 7, 7, 6, 5];
  const energy = E0, appetite = A0, sleep = S0, glasses = G0;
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

  // A sample Ask Noor chat so judges can see history and "continue this chat" without spending any AI calls.
  const H = 3600_000;
  const E = (i: number, day: number, ago: number, q: string, a: string, status: AskEntry["status"]): AskEntry => ({ id: `demo-ask-${i}`, ts: Date.now() - ago, day, q, a, status });
  const askHistory: AskEntry[] = [
    E(3, 6, 90 * H, "I have period cramps and feel tired. What should I eat?", "I'm sorry you're not feeling great. Warm, iron-rich meals like daal, spinach and dates can be gentle on you. I switched today to regular daytime meals; please check with your clinician if the cramps are severe.", "applied"),
    E(1, 7, 70 * H, "I don't want egg at Sehri today", "Done: I took egg out of today's Sehri and swapped in a similar-protein option (daal and yoghurt) instead. Check it and apply if it looks right.", "applied"),
    E(2, 8, 50 * H, "I'm going out with friends for Sehri and will probably eat nahari", "Enjoy your time with friends! Nahari is rich, so I made two Sehri options: one built around nahari with a lighter side, and one that balances it with yoghurt and a fruit. Water between meals will help.", "applied"),
    E(4, 9, 26 * H, "Something lighter for Iftar", "Here is a lighter Iftar: dates, a clear soup-style daal, salad and one roti, with less frying. You can review it before it changes anything.", "pending"),
    E(5, DONE + 1, 2 * H, "What is a good way to break my fast with high blood pressure?", "Start with water and one or two dates, then a small meal and avoid extra salt and pickles. For medicine timing, please ask your clinician; I can't advise on that.", "info"),
  ];

  return {
    locale: base.locale, theme: base.theme, city: base.city,
    profile, estimate: estimate(profile), plan, summary: "", day: DONE + 1, startDate: isoDate(start),
    meals, checkins, readings, hydration, notify: false, period, periodMeals: {}, docs, grocery: [], pantry: ["ing:rice", "ing:atta", "ing:oil", "ing:spices"], askHistory,
  };
}
