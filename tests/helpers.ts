import type { Profile } from "../artifacts/noor-pulse/src/lib/types";

export const baseProfile = (): Profile => ({
  age: 30, sex: "male", heightCm: 175, weightKg: 75, activity: "light", goal: "maintain", diet: "any",
  allergies: [], conditions: [], clinicianStatus: "not_yet", clinicianNotes: "", mealsPerDay: 2, sleepHours: 7, usualWater: 6, typicalDay: "",
});
