import type { Profile } from "./types";

export type Heard = { key: string; icon: string; label: string; value: string };
export type VoiceResult = { patch: Partial<Profile>; conditions: string[]; allergies: string[]; heard: Heard[] };

const num = (s: string) => parseFloat(s.replace(",", "."));
const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
const WORDS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/**
 * Reads a spoken (or typed) self-introduction in English, Roman Urdu or Urdu script and picks out the profile fields it can be sure of.
 * Pure rules: no AI call, no tokens, nothing leaves the device. Anything it can't find is left for the user to set by hand.
 */
export function parseVoiceProfile(raw: string): VoiceResult {
  let s = " " + toLatinDigits(raw).toLowerCase().replace(/[.,;!?]/g, (m) => (m === "." ? "." : " ")) + " ";
  s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/g, (_, a, b) =>
    String(WORDS[a] + ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"].indexOf(b)));
  s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g, (w) => String(WORDS[w]));
  const patch: Partial<Profile> = {};
  const heard: Heard[] = [];
  const add = (key: string, icon: string, label: string, value: string) => heard.push({ key, icon, label, value });

  // Sex (check "female" before "male"; "woman" before "man")
  if (/\b(female|woman|girl|lady|she|aurat|khatoon)\b|عورت|خاتون|لڑکی/.test(s)) { patch.sex = "female"; add("sex", "👩", "Sex", "Female"); }
  else if (/\b(male|man|boy|gentleman|mard|aadmi)\b|مرد|آدمی|لڑکا/.test(s)) { patch.sex = "male"; add("sex", "👨", "Sex", "Male"); }
  else if (/\b(non[- ]?binary|intersex|transgender)\b/.test(s)) { patch.sex = "other"; add("sex", "🧑", "Sex", "Other"); }

  // Age
  const age = s.match(/\b(\d{2})\s*(?:years?|yrs?|yr|saal|sal)\b/) ?? s.match(/\bage(?:\s+is)?\s+(\d{2})\b/) ?? s.match(/\b(\d{2})\s*(?:year old|years old)\b/) ?? s.match(/(\d{2})\s*سال/);
  if (age) { const n = Math.round(num(age[1])); if (n >= 18 && n <= 90) { patch.age = n; add("age", "🎂", "Age", `${n}`); } }

  // Weight
  const kg = s.match(/\b(\d{2,3}(?:\.\d)?)\s*(?:kg|kgs|kilo|kilos|kilogram|kilograms)\b/) ?? s.match(/(\d{2,3}(?:\.\d)?)\s*کلو/) ?? s.match(/\bweigh(?:t|s)?(?:\s+is)?\s+(\d{2,3}(?:\.\d)?)\b/);
  if (kg) { const n = num(kg[1]); if (n >= 30 && n <= 250) { patch.weightKg = Math.round(n * 10) / 10; add("weight", "⚖️", "Weight", `${patch.weightKg} kg`); } }
  else { const lb = s.match(/\b(\d{2,3})\s*(?:lb|lbs|pounds?)\b/); if (lb) { const n = Math.round(num(lb[1]) * 0.4536 * 10) / 10; if (n >= 30 && n <= 250) { patch.weightKg = n; add("weight", "⚖️", "Weight", `${n} kg`); } } }

  // Height: cm, or feet + inches ("5 feet 7", "5 foot 7 inches", "5'7")
  const cm = s.match(/\b(\d{3}(?:\.\d)?)\s*(?:cm|cms|centimet(?:er|re)s?)\b/) ?? s.match(/(\d{3})\s*سینٹی/) ?? s.match(/\bheight(?:\s+is)?\s+(\d{3})\b/);
  const ft = s.match(/\b(\d)\s*(?:feet|foot|ft|fut|'|′)\s*(?:and\s+)?(\d{1,2})?\s*(?:inch(?:es)?|in|"|″)?/);
  if (cm) { const n = num(cm[1]); if (n >= 120 && n <= 220) { patch.heightCm = Math.round(n); add("height", "📏", "Height", `${patch.heightCm} cm`); } }
  else if (ft) { const inch = ft[2] ? Math.min(11, parseInt(ft[2], 10)) : 0; const n = Math.round((parseInt(ft[1], 10) * 12 + inch) * 2.54); if (n >= 120 && n <= 220) { patch.heightCm = n; add("height", "📏", "Height", `${ft[1]}′ ${inch}″ (${n} cm)`); } }

  // Goal
  if (/(lose|losing|reduce|reduction|slim|weight loss|fat loss|kam karna|kam kar|وزن کم|کم کرنا)/.test(s)) { patch.goal = "lose"; add("goal", "🌿", "Goal", "Gentle weight loss"); }
  else if (/(gain|bulk|put on weight|weight gain|increase my weight|وزن بڑھ|بڑھانا)/.test(s)) { patch.goal = "gain"; add("goal", "💪", "Goal", "Gentle weight gain"); }
  else if (/(maintain|balanced|stay the same|keep my weight|برقرار)/.test(s)) { patch.goal = "maintain"; add("goal", "⚖️", "Goal", "Stay balanced"); }

  // Diet
  if (/\b(vegetarian|veggie|veg only|no meat|pure veg)\b|سبزی خور/.test(s)) { patch.diet = "vegetarian"; add("diet", "🥗", "Diet", "Vegetarian"); }

  // Activity
  if (/(very active|physical job|athlete|intense training|heavy work|labou?r)/.test(s)) { patch.activity = "high"; add("activity", "🏋️", "Activity", "Very active"); }
  else if (/(moderately active|gym|exercise|workout|jogging)/.test(s)) { patch.activity = "moderate"; add("activity", "🏃", "Activity", "Moderately active"); }
  else if (/(desk|sitting|sedentary|office job|mostly sit|baith)/.test(s)) { patch.activity = "low"; add("activity", "🪑", "Activity", "Mostly sitting"); }
  else if (/(lightly active|walk|walking|chores)/.test(s)) { patch.activity = "light"; add("activity", "🚶", "Activity", "Lightly active"); }

  // Built-in conditions
  const conditions: string[] = [];
  const cond = (id: string, re: RegExp, label: string) => { if (re.test(s)) { conditions.push(id); add("c_" + id, "🩺", "Condition", label); } };
  cond("diabetes", /(diabet|sugar patient|blood sugar|sugar ki|شوگر|ذیابیطس)/, "Diabetes");
  cond("hypertension", /(hypertension|high blood pressure|high bp|\bbp\b|blood pressure|بلڈ پریشر)/, "High blood pressure");
  cond("kidney", /(kidney|renal|گردے)/, "Kidney disease");
  cond("cardiac", /(heart (?:disease|condition|patient|problem)|cardiac|دل کی)/, "Heart condition");
  if (patch.sex !== "male") cond("pregnancy", /(pregnan|expecting|حاملہ)/, "Pregnancy");

  // Built-in allergy groups
  const allergies: string[] = [];
  const alg = (id: string, re: RegExp, label: string) => { if (re.test(s)) { allergies.push(id); add("a_" + id, "⚠️", "Allergy", label); } };
  if (/(allerg|intoleran|can'?t (?:eat|have|take)|cannot (?:eat|have)|الرجی)/.test(s)) {
    alg("dairy", /(milk|dairy|lactose|دودھ)/, "Dairy");
    alg("gluten", /(gluten|wheat|celiac|coeliac|گندم)/, "Gluten");
    alg("nuts", /(nut|nuts|peanut|almond|cashew|walnut|مونگ پھلی)/, "Nuts");
    alg("egg", /\b(egg|eggs|anda)\b|انڈ/, "Egg");
  }
  return { patch, conditions, allergies, heard };
}
