import { foodById } from "./foods";
import { allowedFood } from "./rules";
import type { Adjustment, Estimate, MealItem, PlanDay, Profile } from "./types";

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

// ── Marking a day as a period day: carry over what the user asked for, drop what doesn't suit, and say why ──
const HEAVY_IDS = new Set(["fries", "paratha", "pizza_slice", "chowmein"]);
/** Fried, very salty or very oily foods: left out of period-day meals (a general comfort rule, not medical advice). */
export const heavyForPeriod = (id: string) => { const f = foodById(id); return !!f && (f.sodium === "high" || /fried/i.test(f.note) || HEAVY_IDS.has(id)); };
const slotFor = (meal?: string): keyof PeriodMeals => meal === "sehri" || meal === "breakfast" ? "breakfast" : meal === "iftar" || meal === "dinner" ? "dinner" : meal === "lunch" ? "lunch" : "snack";

type TT = (key: string, vars?: Record<string, string | number>) => string;

/**
 * What changes when `day` becomes a period day. Foods the user asked Noor for earlier that day are kept
 * (added to the matching period meal) unless they are heavy/fried/salty, in which case they are left out with a reason.
 */
export function periodSwitch(plan: PlanDay | undefined, day: number, p: Profile, existing: PeriodMeals | undefined, t: TT, name: (id: string) => string): { meals: PeriodMeals; adjustments: Adjustment[] } {
  const meals: PeriodMeals = JSON.parse(JSON.stringify(existing ?? periodPlan(p)));
  const adjustments: Adjustment[] = [{
    day, ruleId: "period_switch",
    change: t("Switched today to period-day meals"),
    reason: t("You marked today as a period day, so Noor Pulse suggests regular, iron-rich meals instead of the Sehri and Iftar plan."),
  }];
  const asks = (plan?.adjustments ?? []).filter((a) => a.ruleId === "ask_noor" && a.asked?.length);
  const kept: string[] = [], slots = new Set<string>();
  const seen = new Set<string>();
  for (const a of asks) {
    for (const it of a.asked!) {
      const f = foodById(it.foodId);
      if (!f || seen.has(it.foodId) || ["dates", "water", "lemon_water"].includes(it.foodId) || !allowedFood(f, p)) continue;
      seen.add(it.foodId);
      if (heavyForPeriod(it.foodId)) {
        adjustments.push({ day, ruleId: "period_switch", change: t("Period day: left out {food}", { food: name(it.foodId) }), reason: t("You asked for {food} earlier today, but fried, salty or very oily foods can make bloating and cramps feel worse for some people, so it isn't in today's period-day meals. A small portion is still your choice.", { food: name(it.foodId) }) });
      } else {
        const slot = slotFor(a.meal);
        const opts = meals[slot].length ? meals[slot] : [[]];
        if (!opts.some((o) => o.some((x) => x.foodId === it.foodId))) opts[0] = [...opts[0], { foodId: it.foodId, qty: it.qty || 1 }];
        meals[slot] = opts;
        kept.push(name(it.foodId)); slots.add(t(slot));
      }
    }
  }
  if (kept.length) adjustments.push({ day, ruleId: "period_switch", change: t("Period day: kept {food}", { food: kept.join(", ") }), reason: t("You asked for this earlier today and it suits a period day, so it is now in your period-day meals ({meal}).", { meal: Array.from(slots).join(", ") }) });
  return { meals, adjustments };
}
