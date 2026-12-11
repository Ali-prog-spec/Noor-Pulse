// @ts-nocheck
import { foodById } from "./foods";
import { allowedFood } from "./rules";
import type { Estimate, MealItem, Profile } from "./types";

const I = (foodId: string, qty = 1): MealItem => ({ foodId, qty });

/** Mark `len` days starting at `start` (clamped to Ramadan days 1–30). */
export const rangeDays = (start: number, len: number) =>
  Array.from({ length: len }, (_, k) => start + k).filter((d) => d >= 1 && d <= 30);

export type PeriodMeals = { breakfast: MealItem[][]; lunch: MealItem[][]; dinner: MealItem[][]; snack: MealItem[][] };

// Iron + vitamin C pairings, gentle protein, warm comforting options; no fixed medical claims.
const TEMPLATES: PeriodMeals = {
  breakfast: [[I("roti"), I("omelette"), I("orange")], [I("oats"), I("banana"), I("almonds")], [I("roti"), I("daal"), I("dahi")]],
  lunch: [[I("rice"), I("daal"), I("sabzi"), I("lemon_water")], [I("roti", 2), I("chana_masala"), I("salad")], [I("khichdi"), I("raita"), I("guava")]],
  dinner: [[I("roti"), I("aloo_gosht"), I("salad")], [I("roti"), I("rajma"), I("salad")], [I("soup"), I("roti"), I("sabzi")]],
  snack: [[I("dates", 3), I("almonds")], [I("pomegranate"), I("green_tea")], [I("banana"), I("milk")]],
};

const keep = (opts: MealItem[][], p: Profile) =>
  opts.map((o) => o.filter((i) => { const f = foodById(i.foodId); return !!f && allowedFood(f, p); })).filter((o) => o.length >= 1).slice(0, 2);

export function periodPlan(p: Profile): PeriodMeals {
  return { breakfast: keep(TEMPLATES.breakfast, p), lunch: keep(TEMPLATES.lunch, p), dinner: keep(TEMPLATES.dinner, p), snack: keep(TEMPLATES.snack, p) };
}

export const PERIOD_TIPS = [
  "Many women don't fast on period days. Follow your own practice and guidance; Noor Pulse just helps you eat well on these days.",
  "Eat regular meals through the day. Iron-rich foods like daal, chana, rajma, leafy sabzi, eggs, dates and pomegranate help replace what the body loses.",
  "Pair iron-rich foods with vitamin C (lemon, orange, guava, salad) to help your body absorb the iron better.",
  "Drink water regularly. Warm drinks such as kahwa or green tea can feel soothing; go easy on very salty, fried or sugary food if you feel bloated.",
  "If you have severe pain, very heavy bleeding, or feel dizzy or faint, please speak to a doctor.",
];

export const periodKcal = (est: Estimate) => est.tdee;

/** Period data is shown and used for women only. */
/** Period features: women, or anyone of "other" sex who turned period tracking on. */
export const periodEnabled = (p?: { sex?: string; trackPeriod?: boolean } | null): boolean => !!p && (p.sex === "female" || (p.sex === "other" && !!p.trackPeriod));
export const myPeriodDays = (s: { profile: { sex?: string; trackPeriod?: boolean } | null; period?: number[] }): number[] => (periodEnabled(s.profile) ? s.period ?? [] : []);
export const isPeriodDay = (s: { profile: { sex?: string; trackPeriod?: boolean } | null; period?: number[] }, day: number) => myPeriodDays(s).includes(day);
