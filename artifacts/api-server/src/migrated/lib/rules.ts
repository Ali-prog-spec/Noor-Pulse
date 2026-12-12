// @ts-nocheck
import { foodById, Food, FOODS } from "./foods";
import { STRONG_REVIEW_CONDITIONS, STRONG_REVIEW_GROUPS } from "./safety";
import type { Adjustment, CheckIn, Estimate, MealItem, PlanDay, Profile } from "./types";

const round = (n: number) => Math.round(n);
const MULT = { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725 } as const;

const own = (o: object, k: unknown) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const strList = (v: unknown, max: number, len = 40): string[] =>
  Array.isArray(v) ? Array.from(new Set(v.filter((x) => typeof x === "string").map((x: string) => x.trim().slice(0, len)).filter(Boolean))).slice(0, max) : [];
const clampN = (v: unknown, lo: number, hi: number, dflt: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);

/** Anything a browser sends is shaped into a well-formed profile first: wrong types, huge lists and odd values can't reach the rules. */
export function sanitizeProfile(raw: any): Partial<Profile> {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out: any = {
    age: p.age, sex: p.sex, heightCm: p.heightCm, weightKg: p.weightKg, activity: p.activity, goal: p.goal,
    diet: p.diet === "vegetarian" ? "vegetarian" : "any",
    trackPeriod: p.trackPeriod === true,
    conditions: strList(p.conditions, 12), allergies: strList(p.allergies, 10),
    clinicianStatus: p.clinicianStatus === "discussed" ? "discussed" : "not_yet",
    clinicianNotes: typeof p.clinicianNotes === "string" ? p.clinicianNotes.slice(0, 1000) : "",
    mealsPerDay: Math.round(clampN(p.mealsPerDay, 2, 6, 3)), sleepHours: clampN(p.sleepHours, 3, 12, 7), usualWater: Math.round(clampN(p.usualWater, 0, 20, 6)),
    typicalDay: typeof p.typicalDay === "string" ? p.typicalDay.slice(0, 500) : "",
    usualFoods: (Array.isArray(p.usualFoods) ? p.usualFoods : []).filter((i: any) => i && typeof i.foodId === "string" && foodById(i.foodId) && Number.isFinite(i.qty))
      .slice(0, 40).map((i: any) => ({ foodId: i.foodId, qty: clampN(i.qty, 0.25, 20, 1) })),
    customAllergies: (Array.isArray(p.customAllergies) ? p.customAllergies : []).filter((c: any) => c && typeof c === "object").slice(0, 12).map((c: any) => ({
      ...c, id: String(c.id ?? "").slice(0, 60), name: String(c.name ?? "").slice(0, 50), category: ["dairy", "gluten", "nuts", "egg"].includes(c.category) ? c.category : "other",
      keywords: strList(c.keywords, 10, 30), foods: (Array.isArray(c.foods) ? c.foods : []).filter((f: any) => f && foodById(f.id)).slice(0, 40).map((f: any) => ({ id: f.id, why: typeof f.why === "string" ? f.why.slice(0, 100) : undefined })),
    })),
    customConditions: (Array.isArray(p.customConditions) ? p.customConditions : []).filter((c: any) => c && typeof c === "object").slice(0, 10).map((c: any) => ({
      ...c, id: String(c.id ?? "").slice(0, 60), name: String(c.name ?? "").slice(0, 80), group: String(c.group ?? "other").slice(0, 30), summary: String(c.summary ?? "").slice(0, 300),
    })),
  };
  if (p.diabetesType === "type1" || p.diabetesType === "type2" || p.diabetesType === "unsure") out.diabetesType = p.diabetesType;
  return out;
}

export function validateProfile(p: Partial<Profile>): string[] {
  const errs: string[] = [];
  const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  if (!num(p.age) || p.age! < 18 || p.age! > 90) errs.push("Age must be between 18 and 90 (this MVP is for adults).");
  if (!num(p.heightCm) || p.heightCm! < 120 || p.heightCm! > 220) errs.push("Height must be between 120 and 220 cm.");
  if (!num(p.weightKg) || p.weightKg! < 30 || p.weightKg! > 250) errs.push("Weight must be between 30 and 250 kg.");
  if (p.sex !== "male" && p.sex !== "female" && p.sex !== "other") errs.push("Please choose a sex for the energy equation.");
  if (!own(MULT, p.activity)) errs.push("Please choose an activity level.");
  if (!p.goal || !["maintain", "lose", "gain"].includes(p.goal)) errs.push("Please choose a goal.");
  if (!errs.length) {
    const bmi = p.weightKg! / Math.pow(p.heightCm! / 100, 2);
    if (bmi < 13 || bmi > 70) errs.push("That height and weight don't look right together. Please double-check them.");
    else if (bmi < 18.5 && p.goal === "lose") errs.push("Weight loss isn't offered for an underweight body size. Choose “Stay balanced” or “Gentle weight gain”, and please speak with a clinician.");
    if (p.sex === "male" && (p.conditions ?? []).includes("pregnancy")) errs.push("Pregnancy can't be selected for this profile. Please check the sex and health answers.");
  }
  return errs;
}

// Mifflin-St Jeor, presented as an estimate only. Mild goal adjustment, never aggressive restriction.
export function estimate(p: Profile): Estimate {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  const bmr = p.sex === "male" ? base + 5 : p.sex === "other" ? base - 78 : base - 161; // "other": midpoint of the two equations
  const tdee = bmr * MULT[p.activity];
  let adj = 0;
  if (p.goal === "lose") adj = -Math.min(300, tdee * 0.1);
  if (p.goal === "gain") adj = Math.min(300, tdee * 0.1);
  const floor = p.sex === "male" ? 1500 : p.sex === "other" ? 1350 : 1200;
  const target = Math.max(floor, tdee + adj);
  return {
    bmr: round(bmr),
    tdee: round(tdee),
    target: round(target),
    low: round(target * 0.9),
    high: round(target * 1.1),
    proteinLow: round(p.weightKg * 0.8),
    proteinHigh: round(p.weightKg * 1.2),
  };
}

type CondProfile = Pick<Profile, "conditions"> & { customConditions?: Profile["customConditions"] };
export const needsClinicianReview = (p: CondProfile) =>
  (p.customConditions ?? []).length > 0 ||
  p.conditions.some((c) => c === "diabetes" || c === "hypertension" || STRONG_REVIEW_CONDITIONS.includes(c));

export const needsStrongReview = (p: CondProfile) =>
  p.conditions.some((c) => STRONG_REVIEW_CONDITIONS.includes(c)) ||
  (p.customConditions ?? []).some((c) => STRONG_REVIEW_GROUPS.includes(c.group));

const TAGS = ["dairy", "gluten", "nuts", "egg"];
/** Preset allergy chips + categories of free-text allergies → food tags; plus keywords for everything else. */
export function allergenSet(p: Pick<Profile, "allergies" | "customAllergies">) {
  const custom = p.customAllergies ?? [];
  const tags = Array.from(new Set([...p.allergies, ...custom.map((c) => c.category).filter((c) => TAGS.includes(c))]));
  const keywords = Array.from(new Set(custom.flatMap((c) => c.keywords).map((k) => k.toLowerCase().trim()).filter((k) => k.length >= 3)));
  // catalogue foods the AI identified as containing a free-text allergen: foodId -> allergy name
  const foodIds: Record<string, string> = {};
  for (const c of custom) for (const f of c.foods ?? []) if (foodById(f.id)) foodIds[f.id] = c.name;
  return { tags, keywords, foodIds };
}
const keywordHit = (f: Food, keywords: string[]) => {
  const hay = [f.name, ...f.aliases].join(" ").toLowerCase();
  return keywords.some((k) => hay.includes(k));
};

export function allowedFood(f: Food, p: Profile): boolean {
  const al = allergenSet(p);
  if (f.tags.some((t) => al.tags.includes(t)) || keywordHit(f, al.keywords) || f.id in al.foodIds) return false;
  if (p.diet === "vegetarian" && f.tags.includes("nonveg")) return false;
  // Lower-sodium education only for hypertension; other conditions get general (non-prescriptive) options.
  if (p.conditions.includes("hypertension") && !needsStrongReview(p) && f.sodium === "high") return false;
  return true;
}

export function allergyHits(items: MealItem[], allergies: string[], keywords: string[] = [], foodIds: Record<string, string> = {}): string[] {
  const hits = new Set<string>();
  for (const it of items) {
    const f = foodById(it.foodId);
    f?.tags.forEach((t) => allergies.includes(t) && hits.add(t));
    if (f && keywords.length) keywords.forEach((k) => keywordHit(f, [k]) && hits.add(k));
    if (f && f.id in foodIds) hits.add(foodIds[f.id]);
  }
  return Array.from(hits);
}

export function nutrition(items: MealItem[], scale = 1) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const it of items) {
    const f = foodById(it.foodId);
    if (!f) continue;
    const q = it.qty * scale;
    t.kcal += f.kcal * q;
    t.protein += f.protein * q;
    t.carbs += f.carbs * q;
    t.fat += f.fat * q;
  }
  return { kcal: round(t.kcal), protein: round(t.protein), carbs: round(t.carbs), fat: round(t.fat) };
}

const I = (foodId: string, qty = 1): MealItem => ({ foodId, qty });

const SEHRI: MealItem[][] = [
  [I("roti", 2), I("daal"), I("dahi")],
  [I("omelette"), I("roti"), I("milk")],
  [I("oats"), I("banana"), I("almonds")],
  [I("khichdi"), I("raita")],
  [I("paratha"), I("egg_boiled", 2), I("milk")],
  [I("roti", 2), I("sabzi"), I("dahi")],
  [I("daliya"), I("milk"), I("dates", 2)],
];
const IFTAR: MealItem[][] = [
  [I("dates", 3), I("water", 2), I("fruit_chaat"), I("chicken_karahi"), I("roti"), I("salad")],
  [I("dates", 3), I("lemon_water"), I("chana_chaat"), I("biryani"), I("raita")],
  [I("dates", 3), I("water"), I("daal"), I("rice"), I("sabzi"), I("salad")],
  [I("dates", 3), I("sharbat"), I("samosa"), I("chana_chaat"), I("roti"), I("salad")],
  [I("dates", 3), I("water"), I("chicken_tikka", 2), I("roti"), I("salad"), I("raita")],
  [I("dates", 3), I("lemon_water"), I("haleem"), I("salad")],
  [I("dates", 3), I("water"), I("khichdi"), I("sabzi"), I("dahi")],
  [I("dates", 3), I("water"), I("daal"), I("roti", 2), I("sabzi"), I("fruit_chaat")],
];

function filterTemplate(t: MealItem[], p: Profile): MealItem[] {
  return t.filter((it) => {
    const f = foodById(it.foodId);
    return f ? allowedFood(f, p) : false;
  });
}

function pickOptions(pool: MealItem[][], start: number, p: Profile, count: number): MealItem[][] {
  const out: MealItem[][] = [];
  for (let i = 0; i < pool.length && out.length < count; i++) {
    const t = filterTemplate(pool[(start + i) % pool.length], p);
    if (t.filter((x) => x.foodId !== "dates" && x.foodId !== "water").length >= 2) out.push(t);
  }
  if (!out.length) out.push([I("dates", 3), I("water", 2), I("salad")]); // always-safe fallback
  return out;
}

function routineFor(day: number, p: Profile): string[] {
  const r = ["Set your own hydration reminders between Iftar and Sehri (no fixed volume is prescribed)."];
  if (day <= 3) r.push("Days 1-3: we are learning your real eating pattern. Log meals and check in daily.");
  else if (day <= 7) r.push("Days 4-7: small portion and preference adjustments begin; review your first weekly summary.");
  else if (day <= 14) r.push("Days 8-14: look for repeating patterns such as missed Sehri, low appetite or poor sleep.");
  else if (day <= 21) r.push("Days 15-21: refine meal variety and routine based on what you actually followed.");
  else r.push("Days 22-30: keep a realistic routine; a post-Ramadan transition summary will be prepared.");
  r.push(p.sleepHours < 7 ? "Aim for a realistic bedtime and, if possible, a short nap." : "Keep a consistent sleep window around Sehri.");
  if (day % 7 === 0) r.push("Weekly check: how did energy, appetite and sleep trend this week?");
  return r;
}

// The same plain "daal" every day gets boring: rotate through named lentils and kala chana (all similar in protein and calories).
const DAAL_ROTATION = ["daal", "daal_moong", "daal_chana", "daal_mash", "kala_chana"];
const varyDaal = (opts: MealItem[][], d: number, k: number): MealItem[][] => opts.map((o, oi) => o.map((x) => (x.foodId === "daal" ? { ...x, foodId: DAAL_ROTATION[(d + k + oi) % DAAL_ROTATION.length] } : x)));


// Last ten nights: the night of day N+1 begins at Iftar of day N. On odd nights (21, 23, 25, 27, 29) the Iftar is a little lighter and Sehri is kept unhurried, so there is energy for night prayers. General wellness only.
export const oddNightIftar = (d: number) => d >= 20 && d <= 28 && d % 2 === 0;
export const oddNightSehri = (d: number) => d >= 21 && d <= 29 && d % 2 === 1;
export function oddNightAdjustments(day: number, lowEnergy = false): Adjustment[] {
  const out: Adjustment[] = [];
  if (oddNightIftar(day)) out.push({
    day, ruleId: "odd_night_iftar",
    change: "Lighter Iftar (about 85%) so you have energy for night prayers.",
    reason: `Tonight is night ${day + 1}, one of the odd nights of the last ten. Many people stay up for extra prayer, so Iftar is a little lighter and easier to digest. Add more if you are still hungry${lowEnergy ? "; your energy was low today, so do not skip it" : ""}.`,
  });
  if (oddNightSehri(day)) out.push({
    day, ruleId: "odd_night_sehri",
    change: "Unhurried Sehri with slow-release foods and water.",
    reason: `After the night of prayer, Sehri matters more. Take your time, include daal, yoghurt or oats for steady energy, and drink water${lowEnergy ? ". Your energy was low yesterday, so do not skip Sehri" : ""}. A short rest afterwards helps.`,
  });
  return out;
}

export function generatePlan(p: Profile): PlanDay[] {
  const days: PlanDay[] = [];
  for (let d = 1; d <= 30; d++) {
    days.push({
      day: d,
      sehri: varyDaal(pickOptions(SEHRI, d - 1, p, 2), d, 0),
      iftar: varyDaal(pickOptions(IFTAR, d - 1, p, 2), d, 2),
      routine: routineFor(d, p),
      scale: { sehri: 1, iftar: oddNightIftar(d) ? 0.85 : 1 },
      adjustments: oddNightAdjustments(d),
    });
  }
  return days;
}

export type AdaptResult = { scale: { sehri: number; iftar: number }; adjustments: Adjustment[]; persistentLowAppetite: boolean };

// Transparent, deterministic rules. Check-in for `day` shapes `day + 1`.
export function adaptRules(day: number, checkins: CheckIn[]): AdaptResult {
  const today = checkins.find((c) => c.day === day);
  const adjustments: Adjustment[] = [];
  const next = day + 1;
  const scale = { sehri: 1, iftar: oddNightIftar(next) ? 0.85 : 1 };
  const sparse = checkins.length < 3;
  const caveat = sparse ? " (based on limited data so far)" : "";
  adjustments.push(...oddNightAdjustments(next, !!today && today.energy <= 2));
  if (!today) return { scale, adjustments, persistentLowAppetite: false };

  const lowDays = checkins.filter((c) => c.day <= day && c.day > day - 3 && c.appetite <= 2).length;
  const persistentLowAppetite = lowDays >= 3;

  if (today.appetite <= 2) {
    scale.sehri = 0.75;
    adjustments.push({
      day: next, ruleId: "low_appetite",
      change: "Smaller, flexible Sehri portions (about 75%).",
      reason: `You reported low appetite today, so tomorrow's Sehri is smaller and flexible; eat what feels manageable${caveat}.`,
    });
  }
  if (persistentLowAppetite) {
    adjustments.push({
      day: next, ruleId: "persistent_low_appetite",
      change: "Suggestion to seek professional advice.",
      reason: "Low appetite on 3 days in a row. Please talk to a doctor or dietitian, especially if it is new or comes with other symptoms.",
    });
  }
  if (today.energy <= 2) {
    adjustments.push({
      day: next, ruleId: "low_energy",
      change: "Gentle review of meal timing, sleep and hydration.",
      reason: `You reported low energy today. Check whether Sehri, sleep or fluids between Iftar and Sehri could be improved${caveat}. We do not diagnose the cause.`,
    });
  }
  if (today.sleep < 6) {
    adjustments.push({
      day: next, ruleId: "poor_sleep",
      change: "Earlier wind-down and a short nap if possible.",
      params: { hours: today.sleep },
      reason: `You slept ${today.sleep}h, so we suggest a realistic earlier bedtime or a short nap tomorrow${caveat}.`,
    });
  }
  if (today.missedSehri) {
    adjustments.push({
      day: next, ruleId: "missed_sehri",
      change: "Balanced Iftar at normal portions; Sehri reminder.",
      reason: "You missed Sehri today. Tomorrow, set a reminder and eat a balanced Iftar at normal portions; no need to compensate by overeating.",
    });
  }
  if (today.glasses <= 2 && today.glasses >= 0) {
    adjustments.push({
      day: next, ruleId: "hydration_light",
      change: "Hydration reminder slots between Iftar and Sehri.",
      reason: "Your fluid log was light today, so consider setting reminders after Iftar, after Taraweeh and at Sehri.",
    });
  }
  return { scale, adjustments, persistentLowAppetite };
}

export function foodName(id: string) {
  return FOODS.find((f) => f.id === id)?.name ?? id;
}
