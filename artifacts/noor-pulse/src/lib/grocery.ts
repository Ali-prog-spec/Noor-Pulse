import { foodById } from "./foods";
import { periodPlan, periodEnabled } from "./period";
import type { MealItem, PlanDay, Profile } from "./types";
import type { PeriodMeals } from "./period";

export const GROCERY_CATS = ["Meat & fish", "Rice, flour & lentils", "Vegetables & fruit", "Dairy & eggs", "Oil, spices & masala", "Tea, sugar & pantry", "Ready-made & drinks"] as const;
export type GroceryCat = (typeof GROCERY_CATS)[number];

type Unit = "g" | "ml" | "pc" | "pack";
type Ing = { name: string; unit: Unit; price: number; cat: GroceryCat }; // price per g / ml / piece / pack

// Rough market prices in PKR (price per gram, per ml, per piece or per packet). They vary by city, shop and season: a budgeting guide only.
const I = (name: string, unit: Unit, price: number, cat: GroceryCat): Ing => ({ name, unit, price, cat });
const M = "Meat & fish", R = "Rice, flour & lentils", V = "Vegetables & fruit", D = "Dairy & eggs", S = "Oil, spices & masala", P = "Tea, sugar & pantry";
export const INGREDIENTS: Record<string, Ing> = {
  chicken: I("Chicken (with bone)", "g", 0.65, M), boneless: I("Boneless chicken", "g", 1.1, M), mutton: I("Mutton", "g", 2.2, M), beef: I("Beef", "g", 1.3, M), trotters: I("Trotters (paya)", "g", 0.6, M), fish: I("Fish", "g", 0.9, M),
  rice: I("Basmati rice", "g", 0.34, R), atta: I("Wheat flour (atta)", "g", 0.15, R), maida: I("Refined flour (maida)", "g", 0.17, R), sooji: I("Semolina (sooji)", "g", 0.2, R), daliya: I("Broken wheat (daliya)", "g", 0.18, R),
  oats: I("Oats", "g", 0.45, R), cornflakes: I("Cornflakes", "g", 0.8, R), pasta: I("Pasta", "g", 0.35, R), noodles: I("Noodles", "g", 0.4, R), bread: I("Bread slices", "pc", 12, R),
  daal: I("Daal masoor", "g", 0.32, R), daal_moong: I("Moong daal", "g", 0.34, R), daal_chana: I("Chana daal", "g", 0.28, R), daal_mash: I("Mash daal", "g", 0.42, R), kalachana: I("Kala chana (black chickpeas)", "g", 0.3, R), chana: I("Chickpeas (chana)", "g", 0.35, R), rajma: I("Rajma / lobia", "g", 0.45, R), papri: I("Papri (ready-made)", "pc", 4, R),
  besan: I("Gram flour (besan)", "g", 0.28, R), peanuts: I("Peanuts", "g", 0.7, P),
  onion: I("Onion", "g", 0.12, V), tomato: I("Tomato", "g", 0.15, V), potato: I("Potato", "g", 0.12, V), cucumber: I("Cucumber", "g", 0.1, V), veg: I("Seasonal vegetables", "g", 0.15, V),
  gingergarlic: I("Ginger-garlic", "g", 0.4, V), greenchili: I("Green chilli", "g", 0.3, V), herbs: I("Coriander & mint", "g", 0.5, V), lemon: I("Lemon", "pc", 15, V),
  dates: I("Dates (khajoor)", "pc", 8, V), banana: I("Banana", "pc", 20, V), apple: I("Apple", "pc", 40, V), orange: I("Orange / kinnow", "pc", 25, V), mango: I("Mango", "pc", 70, V), guava: I("Guava", "pc", 30, V),
  watermelon: I("Watermelon", "g", 0.08, V), melon: I("Melon", "g", 0.1, V), grapes: I("Grapes", "g", 0.45, V), pomegranate: I("Pomegranate", "g", 0.5, V),
  milk: I("Milk", "ml", 0.22, D), yogurt: I("Yoghurt (dahi)", "g", 0.25, D), egg: I("Eggs", "pc", 32, D),
  oil: I("Cooking oil", "ml", 0.52, S), ghee: I("Ghee", "g", 1.2, S), spices: I("Salt, chilli & turmeric", "g", 1.0, S),
  m_biryani: I("Biryani masala", "pack", 70, S), m_karahi: I("Karahi masala", "pack", 70, S), m_nihari: I("Nihari masala", "pack", 80, S), m_haleem: I("Haleem mix", "pack", 120, S), m_korma: I("Korma masala", "pack", 70, S),
  m_salan: I("Salan masala", "pack", 60, S), m_chana: I("Chana masala", "pack", 60, S), m_chaat: I("Chaat masala", "pack", 50, S), m_bbq: I("BBQ / tikka masala", "pack", 70, S),
  m_chapli: I("Chapli kebab masala", "pack", 70, S), m_fried: I("Fried chicken masala", "pack", 60, S), m_fish: I("Fish masala", "pack", 60, S),
  sugar: I("Sugar", "g", 0.17, P), tea: I("Tea leaves", "g", 1.2, P), coffee: I("Coffee", "g", 6, P), greentea: I("Green tea bags", "pc", 10, P), almonds: I("Almonds", "g", 2.2, P), roohafza: I("Rooh Afza", "ml", 0.45, P),
};

// What one serving of each dish needs: [ingredient id, amount in g / ml / pieces / packets].
export const RECIPES: Record<string, [string, number][]> = {
  roti: [["atta", 40]], paratha: [["atta", 60], ["oil", 12]], naan: [["maida", 70], ["yogurt", 10]], rice: [["rice", 70]],
  biryani: [["rice", 90], ["chicken", 120], ["onion", 60], ["tomato", 40], ["yogurt", 30], ["oil", 25], ["gingergarlic", 10], ["greenchili", 5], ["herbs", 10], ["m_biryani", 0.25]],
  daal: [["daal", 50], ["onion", 25], ["tomato", 20], ["oil", 10], ["gingergarlic", 5], ["spices", 3]],
  daal_moong: [["daal_moong", 50], ["onion", 25], ["tomato", 20], ["oil", 10], ["gingergarlic", 5], ["spices", 3]],
  daal_chana: [["daal_chana", 55], ["onion", 25], ["tomato", 20], ["oil", 12], ["gingergarlic", 5], ["spices", 3]],
  daal_mash: [["daal_mash", 50], ["onion", 25], ["tomato", 15], ["oil", 12], ["gingergarlic", 8], ["spices", 3]],
  kala_chana: [["kalachana", 60], ["onion", 30], ["tomato", 25], ["oil", 12], ["gingergarlic", 5], ["spices", 4]],
  chana_chaat: [["chana", 60], ["onion", 20], ["tomato", 25], ["potato", 30], ["lemon", 0.25], ["herbs", 5], ["m_chaat", 0.2]],
  chicken_karahi: [["chicken", 200], ["tomato", 120], ["gingergarlic", 15], ["greenchili", 8], ["oil", 40], ["yogurt", 20], ["m_karahi", 0.25]],
  chicken_tikka: [["boneless", 80], ["yogurt", 20], ["oil", 8], ["gingergarlic", 5], ["m_bbq", 0.1]],
  seekh_kebab: [["beef", 70], ["onion", 15], ["greenchili", 3], ["oil", 8], ["spices", 3], ["m_bbq", 0.1]],
  haleem: [["beef", 80], ["daal", 30], ["daliya", 30], ["onion", 40], ["oil", 20], ["gingergarlic", 10], ["m_haleem", 0.25]],
  khichdi: [["rice", 50], ["daal", 40], ["onion", 20], ["oil", 10], ["spices", 3]],
  sabzi: [["veg", 200], ["onion", 30], ["tomato", 40], ["oil", 15], ["spices", 3]],
  salad: [["cucumber", 80], ["tomato", 60], ["onion", 30], ["lemon", 0.25]],
  egg_boiled: [["egg", 1]], omelette: [["egg", 1], ["onion", 10], ["oil", 8], ["greenchili", 2]],
  dahi: [["yogurt", 150]], raita: [["yogurt", 120], ["cucumber", 30], ["herbs", 3], ["spices", 1]],
  lassi: [["yogurt", 120], ["sugar", 20], ["milk", 80]], milk: [["milk", 250]], chai: [["milk", 120], ["tea", 3], ["sugar", 8]],
  dates: [["dates", 1]], banana: [["banana", 1]], apple: [["apple", 1]], orange: [["orange", 1]], mango: [["mango", 1]], guava: [["guava", 1]],
  watermelon: [["watermelon", 150]], melon: [["melon", 150]], grapes: [["grapes", 120]], pomegranate: [["pomegranate", 100]],
  fruit_chaat: [["apple", 0.5], ["banana", 0.5], ["grapes", 40], ["lemon", 0.25], ["m_chaat", 0.1]],
  sharbat: [["roohafza", 40]], lemon_water: [["lemon", 0.5], ["sugar", 10]],
  samosa: [["maida", 40], ["potato", 50], ["oil", 35], ["spices", 2]],
  kheer: [["milk", 250], ["rice", 30], ["sugar", 40], ["almonds", 5]],
  oats: [["oats", 40], ["milk", 150], ["sugar", 5]], daliya: [["daliya", 50], ["milk", 120], ["sugar", 10]],
  fries: [["potato", 200], ["oil", 50]], chicken_breast: [["boneless", 150], ["oil", 10], ["spices", 3], ["lemon", 0.25]],
  fried_chicken: [["chicken", 150], ["maida", 30], ["oil", 60], ["spices", 4], ["m_fried", 0.1]],
  paratha_roll: [["atta", 60], ["boneless", 70], ["onion", 20], ["oil", 20], ["yogurt", 20]],
  sandwich: [["bread", 2], ["boneless", 50], ["cucumber", 20], ["oil", 5]], bread: [["bread", 1]],
  pasta: [["pasta", 80], ["tomato", 60], ["onion", 20], ["oil", 15], ["boneless", 40]],
  chowmein: [["noodles", 90], ["boneless", 50], ["veg", 60], ["oil", 20], ["onion", 20]],
  nihari: [["beef", 200], ["atta", 10], ["onion", 40], ["oil", 40], ["gingergarlic", 15], ["m_nihari", 0.25]],
  nahari: [["beef", 200], ["atta", 10], ["onion", 40], ["oil", 40], ["gingergarlic", 15], ["m_nihari", 0.25]],
  paya: [["trotters", 300], ["onion", 40], ["oil", 30], ["gingergarlic", 15], ["m_nihari", 0.25]],
  mutton_karahi: [["mutton", 220], ["tomato", 120], ["gingergarlic", 15], ["greenchili", 8], ["oil", 40], ["m_karahi", 0.25]],
  aloo_gosht: [["mutton", 120], ["potato", 100], ["onion", 60], ["tomato", 50], ["oil", 25], ["m_salan", 0.25]],
  korma: [["chicken", 200], ["onion", 100], ["yogurt", 60], ["oil", 40], ["gingergarlic", 15], ["m_korma", 0.25]],
  chapli_kebab: [["beef", 100], ["onion", 20], ["tomato", 20], ["egg", 0.5], ["oil", 40], ["m_chapli", 0.15]],
  aloo_paratha: [["atta", 60], ["potato", 70], ["oil", 15], ["spices", 2]], puri: [["atta", 40], ["oil", 40]],
  halwa: [["sooji", 50], ["sugar", 40], ["ghee", 30], ["almonds", 5]],
  chana_masala: [["chana", 70], ["onion", 40], ["tomato", 50], ["oil", 15], ["m_chana", 0.2]],
  rajma: [["rajma", 60], ["onion", 40], ["tomato", 40], ["oil", 15], ["spices", 3]],
  dahi_bhalla: [["daal", 40], ["yogurt", 100], ["oil", 30], ["m_chaat", 0.2]],
  papdi_chaat: [["papri", 6], ["chana", 30], ["yogurt", 60], ["potato", 30], ["m_chaat", 0.2]],
  zarda: [["rice", 60], ["sugar", 60], ["ghee", 20], ["almonds", 5]],
  fish_fry: [["fish", 150], ["maida", 20], ["oil", 50], ["spices", 4], ["m_fish", 0.1]],
  cornflakes: [["cornflakes", 40], ["milk", 150]],
  soup: [["chicken", 100], ["veg", 40], ["onion", 15], ["oil", 5], ["spices", 2]],
  green_tea: [["greentea", 1]], coffee: [["coffee", 3], ["milk", 150], ["sugar", 8]],
  pakora: [["besan", 40], ["onion", 40], ["potato", 40], ["oil", 50], ["spices", 3]], almonds: [["almonds", 10]], peanuts: [["peanuts", 30]],
  milkshake: [["milk", 250], ["banana", 1], ["sugar", 15]],
};

// Ready-made / takeaway items are bought as they are (rough PKR per serving), not cooked from scratch.
const READY: Record<string, number> = {
  jalebi: 80, pizza_slice: 250, burger_beef: 400, burger_chicken: 450, shawarma: 350, cake: 250, ice_cream: 150, gulab_jamun: 60, kulfi: 100,
  nuggets: 300, golgappa: 100, cola: 100, juice: 80, biscuit: 20, potato_chips: 70, sugarcane: 80, kulcha: 40,
};
const SKIP = new Set(["water"]); // free

export type GroceryLine = {
  foodId: string;       // unique key: "ing:<id>" for an ingredient, or the dish id for a ready-made item
  qty: number;          // amount to buy, in `unit`
  unit: Unit | "serving";
  cat: GroceryCat;
  cost: number;
  name?: string;        // English ingredient name (ready-made items use the dish name instead)
  uses?: string[];      // dishes that need this ingredient (food ids)
};

// Round up to a sensible shop quantity.
const buyQty = (unit: Unit, n: number) => unit === "g" || unit === "ml" ? (n >= 250 ? Math.ceil(n / 50) * 50 : Math.ceil(n / 10) * 10) : Math.max(1, Math.ceil(n - 1e-9));
export const fmtAmount = (unit: GroceryLine["unit"], q: number): string | null =>
  unit === "g" ? (q >= 1000 ? `${+(q / 1000).toFixed(2)} kg` : `${q} g`) : unit === "ml" ? (q >= 1000 ? `${+(q / 1000).toFixed(2)} L` : `${q} ml`) : unit === "pc" ? `${q}` : unit === "pack" ? `${q}` : null;

/** Everything the plan needs from `fromDay` to `toDay` (option 1 of each meal; period days use their regular meals), broken down into ingredients. */
export function groceryList(plan: PlanDay[], fromDay: number, toDay: number, profile: Profile, period: number[], periodMeals: Record<number, PeriodMeals> | undefined, household = 1): GroceryLine[] {
  const people = Math.min(12, Math.max(1, Math.round(household) || 1));
  const tally = new Map<string, number>();
  const add = (items: MealItem[] | undefined, scale = 1) => { for (const i of items ?? []) tally.set(i.foodId, (tally.get(i.foodId) ?? 0) + i.qty * scale * people); };
  for (const d of plan) {
    if (d.day < fromDay || d.day > toDay) continue;
    if (periodEnabled(profile) && period.includes(d.day)) {
      const pm = periodMeals?.[d.day] ?? periodPlan(profile);
      add(pm.breakfast[0]); add(pm.lunch[0]); add(pm.dinner[0]); add(pm.snack[0]);
    } else {
      add(d.sehri[0], d.scale.sehri); add(d.iftar[0], d.scale.iftar);
    }
  }
  const need = new Map<string, { amount: number; uses: Set<string> }>();
  const lines: GroceryLine[] = [];
  for (const [foodId, servings] of tally) {
    if (SKIP.has(foodId) || !foodById(foodId)) continue;
    const recipe = RECIPES[foodId];
    if (recipe) {
      for (const [ing, per] of recipe) { const c = need.get(ing) ?? { amount: 0, uses: new Set<string>() }; c.amount += per * servings; c.uses.add(foodId); need.set(ing, c); }
    } else {
      const qty = Math.max(0.5, Math.round(servings * 2) / 2);
      lines.push({ foodId, qty, unit: "serving", cat: "Ready-made & drinks", cost: Math.round(qty * (READY[foodId] ?? 80)) });
    }
  }
  for (const [id, c] of need) {
    const ing = INGREDIENTS[id]; if (!ing) continue;
    const qty = buyQty(ing.unit, c.amount);
    lines.push({ foodId: "ing:" + id, name: ing.name, qty, unit: ing.unit, cat: ing.cat, cost: Math.round(qty * ing.price), uses: Array.from(c.uses) });
  }
  return lines.sort((a, b) => GROCERY_CATS.indexOf(a.cat) - GROCERY_CATS.indexOf(b.cat) || b.cost - a.cost);
}
