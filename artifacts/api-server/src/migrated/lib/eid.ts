// @ts-nocheck
import { foodById } from "./foods";
import { allowedFood, nutrition } from "./rules";
import type { Estimate, MealItem, Profile } from "./types";

const I = (foodId: string, qty = 1): MealItem => ({ foodId, qty });
export type EidStage = {
  id: "eid" | "days2_3" | "days4_7" | "week2";
  title: string; when: string; tips: string[];
  meals: { breakfast: MealItem[][]; lunch: MealItem[][]; dinner: MealItem[][] } | null;
  kcal: number | null;
};

const BREAKFAST = [[I("roti"), I("omelette"), I("chai")], [I("oats"), I("banana"), I("almonds")], [I("paratha", 0.5), I("daal"), I("dahi")]];
const LUNCH = [[I("rice"), I("daal"), I("sabzi"), I("salad")], [I("roti", 2), I("chicken_karahi"), I("salad")], [I("khichdi"), I("raita")]];
const DINNER = [[I("roti"), I("sabzi"), I("dahi")], [I("chicken_tikka"), I("roti"), I("salad")], [I("daal"), I("roti"), I("salad")]];

const safe = (opts: MealItem[][], p: Profile) =>
  opts.map((o) => o.filter((i) => { const f = foodById(i.foodId); return f && allowedFood(f, p); })).filter((o) => o.length >= 2).slice(0, 2);

/** Rules-based, gentle return to normal eating. Energy shown is the user's own estimated maintenance (TDEE). */
export function eidPlan(p: Profile, est: Estimate): EidStage[] {
  const meals = { breakfast: safe(BREAKFAST, p), lunch: safe(LUNCH, p), dinner: safe(DINNER, p) };
  return [
    {
      id: "eid", title: "Eid day", when: "Day 1 after Ramadan", meals: null, kcal: null,
      tips: [
        "Start with dates and a glass of water, then a normal-sized breakfast. Your body has been used to two meals.",
        "Enjoy the celebration food, but pick one or two servings of sweets and have them after a protein or fibre-rich meal.",
        "Sip water between meals through the day, and keep one lighter meal if you ate a big lunch.",
      ],
    },
    {
      id: "days2_3", title: "Days 2–3: ease back", when: "Gentle transition", meals, kcal: est.tdee,
      tips: [
        "Return to three regular meals, spaced a few hours apart, with a small snack if you feel hungry.",
        "Eat slowly. After a month of fasting, large portions can feel heavy at first.",
        "Keep the protein-and-fibre habit from Sehri at breakfast: daal, eggs, dahi, oats or fruit.",
      ],
    },
    {
      id: "days4_7", title: "Days 4–7: back to your routine", when: "Settling in", meals, kcal: est.tdee,
      tips: [
        "Move meals to your usual times and bring your sleep back to a regular window.",
        "Keep what worked in Ramadan: steady water through the day and lighter fried food.",
        "Notice your energy and appetite. They usually settle within a week.",
      ],
    },
    {
      id: "week2", title: "Week 2 and beyond", when: "Keep it going", meals: null, kcal: null,
      tips: [
        "Keep a regular sleep time and 2–3 regular meals as your base.",
        "Build on one habit you liked from Ramadan, such as a daily walk, no sugary drinks, or a protein-rich breakfast.",
        "If you take medicine or manage a health condition, ask your clinician how to adjust your routine now that Ramadan is over.",
      ],
    },
  ].map((s) => ({ ...s, kcal: s.kcal })) as EidStage[];
}
export const stageKcal = (opts: MealItem[]) => nutrition(opts).kcal;
