export type AllergyItem = {
  id: string;
  name: string; // English display name
  nameUr?: string; // Urdu display name
  category: "dairy" | "gluten" | "nuts" | "egg" | "other";
  keywords: string[]; // lowercase food words used to exclude matching foods
  severity: "mild" | "severe" | "unknown";
  foods?: { id: string; why?: string }[]; // catalogue foods the AI found to contain this allergen ([] = analysed, none found)
};

export type Profile = {
  age: number;
  sex: "male" | "female";
  heightCm: number;
  weightKg: number;
  activity: "low" | "light" | "moderate" | "high";
  goal: "maintain" | "lose" | "gain";
  diet: "any" | "vegetarian";
  allergies: string[]; // preset tags: dairy | gluten | nuts | egg
  customAllergies?: AllergyItem[]; // free-text allergies extracted by AI (or local fallback)
  conditions: string[]; // diabetes | hypertension | low_appetite | kidney | pregnancy | cardiac | frailty | hospitalization
  diabetesType?: "type1" | "type2" | "unsure";
  clinicianStatus: "not_yet" | "discussed";
  clinicianNotes: string; // user-entered, clinician-approved instructions
  mealsPerDay: number;
  sleepHours: number;
  usualWater: number;
  typicalDay: string; // legacy free text (no longer shown)
  usualFoods?: MealItem[]; // foods the user usually eats in a day (cards in the survey)
};

export type MealItem = { foodId: string; qty: number };

export type Adjustment = { day: number; ruleId: string; change: string; reason: string; params?: Record<string, number> };

export type PlanDay = {
  day: number;
  sehri: MealItem[][];
  iftar: MealItem[][];
  routine: string[];
  scale: { sehri: number; iftar: number };
  adjustments: Adjustment[];
};

export type Estimate = {
  bmr: number;
  tdee: number;
  target: number;
  low: number;
  high: number;
  proteinLow: number;
  proteinHigh: number;
};

export type MealLog = {
  id: string;
  day: number;
  mealType: "sehri" | "iftar" | "snack";
  items: MealItem[];
  text: string;
  confidence: "low" | "medium" | "high";
  confirmed: boolean;
};

export type CheckIn = {
  day: number;
  energy: number; // 1-5
  appetite: number; // 1-5
  sleep: number; // hours
  glasses: number;
  symptoms: string;
  missedSehri: boolean;
};

export type Reading = {
  id: string;
  day: number;
  type: "glucose" | "bp";
  value: number; // glucose value, or systolic
  value2?: number; // diastolic
  unit: string;
  context: string;
  ts: number;
};
