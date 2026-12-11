import { foodById } from "./foods";
import { periodPlan, periodEnabled } from "./period";
import type { MealItem, PlanDay, Profile } from "./types";
import type { PeriodMeals } from "./period";

export const GROCERY_CATS = ["Grains & bread", "Protein", "Dairy & eggs", "Fruit & vegetables", "Snacks & sweets", "Spices & masala", "Drinks & other"] as const;
export type GroceryCat = (typeof GROCERY_CATS)[number];

const ids = (s: string) => new Set(s.split(/\s+/));
const CAT_SETS: [GroceryCat, Set<string>][] = [
  ["Grains & bread", ids("roti paratha naan rice biryani khichdi oats daliya bread pasta chowmein aloo_paratha puri kulcha cornflakes sandwich")],
  ["Protein", ids("daal chana_chaat chicken_karahi chicken_tikka seekh_kebab haleem chicken_breast fried_chicken nuggets shawarma nihari mutton_karahi aloo_gosht korma chapli_kebab chana_masala rajma fish_fry nahari paya almonds peanuts")],
  ["Dairy & eggs", ids("egg_boiled omelette dahi raita lassi milk milkshake kheer kulfi ice_cream")],
  ["Fruit & vegetables", ids("sabzi salad dates banana apple fruit_chaat orange mango watermelon grapes pomegranate guava melon potato_chips soup")],
  ["Snacks & sweets", ids("samosa pakora jalebi halwa pizza_slice burger_beef burger_chicken fries paratha_roll cake biscuit dahi_bhalla papdi_chaat golgappa gulab_jamun zarda")],
];
export const catOf = (id: string): GroceryCat => CAT_SETS.find(([, s]) => s.has(id))?.[0] ?? "Drinks & other";

// Rough cost of one serving in PKR (home cooking / local market). Prices vary a lot: this is only a budgeting guide.
const PRICE: Record<string, number> = {
  roti: 15, paratha: 50, naan: 40, rice: 40, biryani: 250, daal: 50, chana_chaat: 80, chicken_karahi: 300, chicken_tikka: 120, seekh_kebab: 100, haleem: 200, khichdi: 70,
  sabzi: 60, salad: 40, egg_boiled: 40, omelette: 60, dahi: 40, raita: 30, lassi: 80, milk: 60, chai: 40, dates: 40, banana: 25, apple: 60, fruit_chaat: 120, sharbat: 40,
  lemon_water: 20, samosa: 40, pakora: 60, jalebi: 80, kheer: 100, oats: 50, daliya: 40, almonds: 80, pizza_slice: 250, burger_beef: 400, burger_chicken: 450, fries: 200,
  chicken_breast: 250, fried_chicken: 300, nuggets: 300, shawarma: 350, paratha_roll: 250, sandwich: 250, bread: 20, pasta: 250, chowmein: 300, ice_cream: 150, cake: 250,
  cola: 100, juice: 80, biscuit: 20, potato_chips: 70, nihari: 350, mutton_karahi: 600, aloo_gosht: 250, korma: 300, chapli_kebab: 250, aloo_paratha: 80, puri: 25, halwa: 100,
  chana_masala: 100, rajma: 100, dahi_bhalla: 120, papdi_chaat: 120, golgappa: 100, gulab_jamun: 60, kulfi: 100, zarda: 120, fish_fry: 300, peanuts: 40, cornflakes: 70,
  soup: 100, green_tea: 20, coffee: 100, milkshake: 200, sugarcane: 80, orange: 40, mango: 80, watermelon: 60, grapes: 80, pomegranate: 100, guava: 40, nahari: 350, paya: 350,
  kulcha: 40, melon: 50,
};
const SKIP = new Set(["water"]); // free

export type GroceryLine = { foodId: string; qty: number; cat: GroceryCat; cost: number; name?: string };

// Ready-made masala packs the cooked dishes need: one packet seasons about 4 servings. Rough PKR per packet.
const MASALA: Record<string, { name: string; price: number }> = {
  biryani: { name: "Biryani masala", price: 70 }, chicken_karahi: { name: "Karahi masala", price: 70 }, mutton_karahi: { name: "Karahi masala", price: 70 },
  nihari: { name: "Nihari masala", price: 80 }, nahari: { name: "Nihari masala", price: 80 }, paya: { name: "Nihari masala", price: 80 }, haleem: { name: "Haleem mix", price: 120 },
  korma: { name: "Korma masala", price: 70 }, aloo_gosht: { name: "Salan masala", price: 60 }, chana_masala: { name: "Chana masala", price: 60 },
  chana_chaat: { name: "Chaat masala", price: 50 }, papdi_chaat: { name: "Chaat masala", price: 50 }, fruit_chaat: { name: "Chaat masala", price: 50 },
  seekh_kebab: { name: "BBQ / tikka masala", price: 70 }, chicken_tikka: { name: "BBQ / tikka masala", price: 70 }, chapli_kebab: { name: "Chapli kebab masala", price: 70 },
  fried_chicken: { name: "Fried chicken masala", price: 60 }, fish_fry: { name: "Fish masala", price: 60 },
};

/** Everything the plan needs from `fromDay` to `toDay` (option 1 of each meal; period days use their regular meals). */
export function groceryList(plan: PlanDay[], fromDay: number, toDay: number, profile: Profile, period: number[], periodMeals: Record<number, PeriodMeals> | undefined): GroceryLine[] {
  const tally = new Map<string, number>();
  const add = (items: MealItem[] | undefined, scale = 1) => { for (const i of items ?? []) tally.set(i.foodId, (tally.get(i.foodId) ?? 0) + i.qty * scale); };
  for (const d of plan) {
    if (d.day < fromDay || d.day > toDay) continue;
    if (periodEnabled(profile) && period.includes(d.day)) {
      const pm = periodMeals?.[d.day] ?? periodPlan(profile);
      add(pm.breakfast[0]); add(pm.lunch[0]); add(pm.dinner[0]); add(pm.snack[0]);
    } else {
      add(d.sehri[0], d.scale.sehri); add(d.iftar[0], d.scale.iftar);
    }
  }
  const food = Array.from(tally.entries())
    .filter(([id]) => !SKIP.has(id) && foodById(id))
    .map(([foodId, q]) => { const qty = Math.max(0.5, Math.round(q * 2) / 2); return { foodId, qty, cat: catOf(foodId), cost: Math.round(qty * (PRICE[foodId] ?? 80)) } as GroceryLine; });
  const packs = new Map<string, { servings: number; price: number }>();
  for (const l of food) { const m = MASALA[l.foodId]; if (m) { const c = packs.get(m.name) ?? { servings: 0, price: m.price }; c.servings += l.qty; packs.set(m.name, c); } }
  const spices: GroceryLine[] = Array.from(packs.entries()).map(([name, c]) => { const qty = Math.max(1, Math.ceil(c.servings / 4)); return { foodId: "masala:" + name, name, qty, cat: "Spices & masala" as GroceryCat, cost: qty * c.price }; });
  return [...food, ...spices]
    .sort((a, b) => GROCERY_CATS.indexOf(a.cat) - GROCERY_CATS.indexOf(b.cat) || b.cost - a.cost);
}
