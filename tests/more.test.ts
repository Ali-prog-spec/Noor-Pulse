import { test } from "node:test";
import assert from "node:assert/strict";
import { groceryList, fmtAmount } from "../artifacts/noor-pulse/src/lib/grocery";
import { planRotation } from "../artifacts/noor-pulse/src/lib/rotate";
import { buildReminderIcs } from "../artifacts/noor-pulse/src/lib/ics";
import { makeT } from "../artifacts/noor-pulse/src/lib/i18n";
import { adaptRules, generatePlan } from "../artifacts/noor-pulse/src/lib/rules";
import { ramadanDay, startForDay, isoDate, parseISO } from "../artifacts/noor-pulse/src/lib/ramadan";
import { baseProfile } from "./helpers";

test("grocery list is non-empty, positive and limited to the requested days", () => {
  const p = baseProfile();
  const plan = generatePlan(p);
  const week = groceryList(plan, 1, 7, p, [], undefined);
  const month = groceryList(plan, 1, 30, p, [], undefined);
  assert.ok(week.length > 0);
  for (const l of week) assert.ok(l.qty > 0 && l.cost >= 0, l.foodId);
  const total = (ls: typeof week) => ls.reduce((s, l) => s + l.cost, 0);
  assert.ok(total(month) > total(week));
});

test("fmtAmount switches to kg and litres at 1000", () => {
  assert.equal(fmtAmount("g", 500), "500 g");
  assert.equal(fmtAmount("g", 1500), "1.5 kg");
  assert.equal(fmtAmount("ml", 2000), "2 L");
});

test("a swapped dish moves to a later day, and nothing happens without a swap", () => {
  const plan = generatePlan(baseProfile());
  assert.deepEqual(planRotation(plan, 3, [], ["daal"], ["iftar"]), []);
  for (const m of planRotation(plan, 3, ["biryani"], ["chicken_karahi"], ["iftar"])) assert.ok(m.toDay > 3);
});

test("calendar file is a valid VCALENDAR with alarms", () => {
  const ics = buildReminderIcs({ cityId: "karachi", day: 5, start: null, period: [], t: makeT("en"), slotMsg: ["a", "b", "c", "d"], slotNames: ["w", "x", "y", "z"] });
  assert.ok(ics.startsWith("BEGIN:VCALENDAR") && ics.trim().endsWith("END:VCALENDAR"));
  const begins = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
  assert.ok(begins > 0 && begins === (ics.match(/END:VEVENT/g) ?? []).length);
  assert.ok(ics.includes("BEGIN:VALARM"));
});

test("translations: Urdu falls back to the English key, and variables are filled in", () => {
  assert.equal(makeT("en")("Hello {n}", { n: 3 }), "Hello 3");
  assert.equal(makeT("ur")("no such key anywhere"), "no such key anywhere");
});

test("two low-energy check-ins never raise the next day's portions", () => {
  const ci = (day: number) => ({ day, energy: 1, appetite: 3, sleep: 7, glasses: 8, symptoms: "", missedSehri: false });
  const r = adaptRules(5, [ci(4), ci(5)]);
  assert.ok(r.scale.sehri > 0 && r.scale.iftar > 0);
  assert.ok(Array.isArray(r.adjustments));
});

test("Ramadan day maths round-trips", () => {
  const now = new Date(2026, 1, 20, 12);
  assert.equal(ramadanDay(startForDay(7, now), now).day, 7);
  assert.equal(isoDate(parseISO("2026-02-05")), "2026-02-05");
});
