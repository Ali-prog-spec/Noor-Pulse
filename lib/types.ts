export type Profile = {
  age: number;
  sex: "male" | "female";
  heightCm: number;
  weightKg: number;
  activity: "low" | "light" | "moderate" | "high";
  goal: "maintain" | "lose" | "gain";
  diet: "any" | "vegetarian";
  allergies: string[]; // dairy | gluten | nuts | egg
  conditions: string[]; // diabetes | hypertension | low_appetite | kidney | pregnancy | cardiac | frailty | hospitalization
  diabetesType?: "type1" | "type2" | "unsure";
  clinicianStatus: "not_yet" | "discussed";
  clinicianNotes: string; // user-entered, clinician-approved instructions
  mealsPerDay: number;
  sleepHours: number;
  usualWater: number;
  typicalDay: string;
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
