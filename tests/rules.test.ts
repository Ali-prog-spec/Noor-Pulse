import { test } from "node:test";
import assert from "node:assert/strict";
import { generatePlan, oddNightAdjustments } from "../artifacts/noor-pulse/src/lib/rules";
import { FOODS, foodById } from "../artifacts/noor-pulse/src/lib/foods";
import { sanitizeAI } from "../artifacts/noor-pulse/src/lib/safety";
import { baseProfile } from "./helpers";

test("generatePlan produces one entry per day with a Sehri and an Iftar", () => {
  const plan = generatePlan(baseProfile());
  assert.ok(plan.length >= 29);
  for (const d of plan) { assert.ok(d.sehri.length > 0); assert.ok(d.iftar.length > 0); }
});

test("plan never contains a food outside the catalogue", () => {
  for (const d of generatePlan(baseProfile())) for (const i of [...d.sehri.flat(), ...d.iftar.flat()]) assert.ok(foodById(i.foodId), i.foodId);
});

test("vegetarian plans contain no meat", () => {
  const veg = new Set(FOODS.filter((f) => f.tags.includes("nonveg")).map((f) => f.id));
  assert.ok(veg.size > 0);
  const plan = generatePlan({ ...baseProfile(), diet: "vegetarian" });
  for (const d of plan) for (const i of [...d.sehri.flat(), ...d.iftar.flat()]) assert.ok(!veg.has(i.foodId), i.foodId);
});

test("odd nights of the last ten get a lighter-iftar adjustment, even nights do not", () => {
  assert.equal(oddNightAdjustments(22)[0]?.ruleId, "odd_night_iftar");
  assert.equal(oddNightAdjustments(21)[0]?.ruleId, "odd_night_sehri");
  assert.equal(oddNightAdjustments(10).length, 0);
});

test("food ids are unique", () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
});

test("sanitizeAI rejects non-strings and over-long text, keeps plain advice", () => {
  assert.equal(sanitizeAI(42), null);
  assert.equal(sanitizeAI("x".repeat(500)), null);
  assert.equal(sanitizeAI("Drink water between iftar and sehri."), "Drink water between iftar and sehri.");
});
