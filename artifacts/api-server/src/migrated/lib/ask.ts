// @ts-nocheck
import { FOODS, foodById } from "./foods";
import { fallbackParse } from "./parse";
import { allowedFood, nutrition } from "./rules";
import type { PeriodMeals } from "./period";
import type { MealItem, Profile } from "./types";

export type Meal = "sehri" | "iftar";
export type AskMeal = "sehri" | "iftar" | "breakfast" | "lunch" | "dinner" | "snack" | "both";
// On a period day the user eats regular meals (breakfast/lunch/dinner/snack) instead of Sehri/Iftar.
export type AskDay = { day: number; sehri: MealItem[][]; iftar: MealItem[][]; isPeriod?: boolean; period?: PeriodMeals };
export type AskChange = { meal: AskMeal; remove: string[]; add: MealItem[]; scope: "today" | "rest"; replace?: MealItem[][] };
export type AskResult = {
  reply: string;
  change: AskChange;
  skipped: { id: string; why: "allergy" | "diet" | "sodium" }[];
  days: AskDay[]; // proposed replacement days (only the ones that change)
  source: "groq" | "fallback";
};

const BASE = new Set(["dates", "water", "lemon_water"]);
const PERIOD_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
type Slot = Meal | (typeof PERIOD_SLOTS)[number];

/** Which meal slots of a given day a request touches (Sehri/Iftar on normal days, regular meals on period days). */
export function targetSlots(meal: AskMeal, isPeriod: boolean): Slot[] {
  if (meal === "both") return isPeriod ? [...PERIOD_SLOTS] : ["sehri", "iftar"];
  if (meal === "sehri" || meal === "breakfast") return [isPeriod ? "breakfast" : "sehri"];
  if (meal === "iftar" || meal === "dinner") return [isPeriod ? "dinner" : "iftar"];
  return isPeriod ? [meal] : []; // lunch / snack exist only on period days
}

/** Deterministic: the AI only proposes food ids; this applies them to the plan. */
export function applyChange(days: AskDay[], ch: AskChange, p: Profile): { days: AskDay[]; skipped: AskResult["skipped"] } {
  const skipped: AskResult["skipped"] = [];
  const adds: MealItem[] = [];
  for (const a of ch.add) {
    const f = foodById(a.foodId);
    if (!f) continue;
    if (!allowedFood(f, p)) {
      const why = p.conditions.includes("hypertension") && f.sodium === "high" ? "sodium" : p.diet === "vegetarian" && f.tags.includes("nonveg") ? "diet" : "allergy";
      skipped.push({ id: f.id, why });
    } else adds.push({ foodId: f.id, qty: Math.min(6, Math.max(0.5, a.qty || 1)) });
  }
  // Situation replans ("eating out at Sehri"): swap whole meal options for an allowed, validated set.
  let replace: MealItem[][] = [];
  if (ch.replace?.length && ch.meal !== "both") {
    for (const opt of ch.replace.slice(0, 3)) {
      const items = opt.flatMap((i) => {
        const f = foodById(i.foodId);
        if (!f) return [];
        if (!allowedFood(f, p)) { if (!skipped.some((k) => k.id === f.id)) skipped.push({ id: f.id, why: p.conditions.includes("hypertension") && f.sodium === "high" ? "sodium" : p.diet === "vegetarian" && f.tags.includes("nonveg") ? "diet" : "allergy" }); return []; }
        return [{ foodId: f.id, qty: Math.min(6, Math.max(0.5, i.qty || 1)) }];
      });
      if (items.length) replace.push(items);
    }
  }
  const rm = new Set(ch.remove.filter((id) => foodById(id)));
  const target = ch.scope === "rest" ? days : days.slice(0, 1);

  const out = target.map((d) => {
    const nd: AskDay = { ...d };
    const slots = targetSlots(ch.meal, !!d.isPeriod);
    const get = (k: Slot): MealItem[][] => (d.isPeriod ? d.period?.[k as keyof PeriodMeals] ?? [] : d[k as Meal]);
    const put = (k: Slot, v: MealItem[][]) => { if (d.isPeriod) nd.period = { ...(nd.period as PeriodMeals), [k]: v }; else nd[k as Meal] = v; };
    if (replace.length && ch.meal !== "both") {
      if (slots[0]) put(slots[0], replace);
      return nd;
    }
    for (const m of slots) {
      put(m, get(m).map((opt) => {
        const removed = opt.filter((i) => rm.has(i.foodId));
        let kept = opt.filter((i) => !rm.has(i.foodId));
        const removedKcal = nutrition(removed).kcal;
        let toAdd = adds;
        if (!removed.length && !adds.length) return opt;
        if (!removed.length && rm.size) return opt; // a swap only touches options that contain the removed food
        // removal with no stated replacement: keep the meal substantial with a safe, allowed alternative
        if (removed.length && !toAdd.length && kept.filter((i) => !BASE.has(i.foodId)).length < 2) {
          const have = new Set(kept.map((i) => i.foodId));
          const alt = FOODS.filter((f) => !rm.has(f.id) && !have.has(f.id) && !BASE.has(f.id) && f.protein >= 8 && f.kcal >= 90 && allowedFood(f, p))
            .sort((a, b) => Math.abs(a.kcal - removedKcal) - Math.abs(b.kcal - removedKcal))[0];
          if (alt) toAdd = [{ foodId: alt.id, qty: 1 }];
        }
        if (removed.length && toAdd.length) {
          // match the removed energy, split across the replacements, in half-servings
          const per = removedKcal / toAdd.length;
          toAdd = toAdd.map((a) => {
            const f = foodById(a.foodId)!;
            const q = adds.some((x) => x.foodId === a.foodId && x.qty !== 1) ? a.qty : Math.min(4, Math.max(0.5, Math.round((per / f.kcal) * 2) / 2));
            return { foodId: a.foodId, qty: q };
          });
        }
        for (const a of toAdd) {
          const ex = kept.find((i) => i.foodId === a.foodId);
          if (ex) kept = kept.map((i) => (i === ex ? { ...i, qty: i.qty + a.qty } : i));
          else kept = [...kept, a];
        }
        return kept;
      }));
    }
    return nd;
  });
  return { days: out, skipped };
}

const NEG = /\b(don'?t|do not|dont|no|not|without|avoid|skip|nahi|nahin|na|hate|allergic|bored of|tired of)\b/;
const SWAP = /\b(?:swap|replace|change|switch|exchange)\s+(.+?)\s+(?:for|with|to|by)\s+(.+)$/; // "swap biryani for daal": remove the first, add the second
const SPLIT = /\b(?:instead of|rather than|in place of|ke bajaye|ki jagah)\b/;

/** Local fallback when Groq is unavailable: handles "no X", "skip X", "X instead of Y". */
export function fallbackAsk(text: string): { change: AskChange; reply: string } {
  const lower = text.toLowerCase();
  const meal: AskChange["meal"] = /\b(sehri|suhoor|sahar|saher)\b/.test(lower) ? "sehri" : /\b(iftar|iftari)\b/.test(lower) ? "iftar" : /\b(breakfast|nashta)\b/.test(lower) ? "breakfast" : /\b(lunch)\b/.test(lower) ? "lunch" : /\b(dinner)\b/.test(lower) ? "dinner" : /\b(snack)\b/.test(lower) ? "snack" : "both";
  const scope: AskChange["scope"] = /\b(every|all|rest|from now|always|daily|each|forever|hamesha|roz)\b/.test(lower) ? "rest" : "today";
  let remove: string[] = [], add: MealItem[] = [];
  const parts = lower.split(SPLIT);
  const sw = lower.match(SWAP);
  if (sw && parts.length < 2) {
    remove = fallbackParse(sw[1]).items.map((i) => i.foodId);
    add = fallbackParse(sw[2]).items;
  } else if (parts.length >= 2) {
    add = fallbackParse(parts[0]).items;
    remove = fallbackParse(parts.slice(1).join(" ")).items.map((i) => i.foodId);
  } else if (NEG.test(lower)) {
    remove = fallbackParse(lower).items.map((i) => i.foodId);
  } else {
    add = fallbackParse(lower).items;
  }
  const outing = /\b(going out|go out|eating out|outside|friends|restaurant|party|invited|invitation|dawat|bahar|hotel)\b/.test(lower);
  const replace = outing && !remove.length && add.length && meal !== "both" ? [add] : undefined;
  if (replace) add = [];
  const reply = remove.length || replace || add.length
    ? "Here's a simple change based on what you asked. Check it and apply if it looks right."
    : "I couldn't match that to foods in your plan. Try naming the food, e.g. “no egg at Sehri” or “biryani instead of daal”.";
  return { change: { meal, remove, add, scope, replace }, reply };
}
