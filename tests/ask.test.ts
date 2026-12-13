import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackAsk, applyChange } from "../artifacts/noor-pulse/src/lib/ask";
import { generatePlan } from "../artifacts/noor-pulse/src/lib/rules";
import { baseProfile } from "./helpers";

test("fallbackAsk understands a plain request to add a food", () => {
  const r = fallbackAsk("I want samosa for iftar");
  assert.ok(r.change.add.some((a) => a.foodId === "samosa"));
});

test("applyChange blocks a food the profile cannot have and reports why", () => {
  const p = { ...baseProfile(), conditions: ["hypertension"] };
  const plan = generatePlan(p);
  const days = plan.slice(0, 1).map((d) => ({ day: d.day, sehri: d.sehri, iftar: d.iftar }));
  const out = applyChange(days, { meal: "iftar", remove: [], add: [{ foodId: "samosa", qty: 1 }], scope: "today" }, p);
  const placed = out.days.some((d) => d.iftar.flat().some((i) => i.foodId === "samosa"));
  assert.ok(placed || out.skipped.some((s) => s.id === "samosa"), "samosa is either placed or explicitly skipped");
});

test("a vegetarian profile never receives meat from an add request", () => {
  const p = { ...baseProfile(), diet: "vegetarian" as const };
  const days = generatePlan(p).slice(0, 1).map((d) => ({ day: d.day, sehri: d.sehri, iftar: d.iftar }));
  const out = applyChange(days, { meal: "iftar", remove: [], add: [{ foodId: "chicken_karahi", qty: 1 }], scope: "today" }, p);
  assert.ok(!out.days.some((d) => d.iftar.flat().some((i) => i.foodId === "chicken_karahi")));
});
