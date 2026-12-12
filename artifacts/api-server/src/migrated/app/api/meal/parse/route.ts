// @ts-nocheck
import { NextResponse } from "next/server";
import { userText } from "@/lib/safety";
import { aiLimit } from "@/lib/ratelimit";
import { FOODS, foodById } from "@/lib/foods";
import { groqJSON, NOT_A_DOCTOR, noteLocal } from "@/lib/groq";
import { confidentParse, fallbackParse, fixGenericFruit, seasonalFruits } from "@/lib/parse";
import { allergyHits, nutrition } from "@/lib/rules";
import type { MealItem } from "@/lib/types";

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const text = userText(body?.text, 400);
  const allergies: string[] = Array.isArray(body?.allergies) ? body.allergies.filter((a: unknown) => typeof a === "string").slice(0, 10) : [];
  const allergyKeywords: string[] = Array.isArray(body?.allergyKeywords) ? body.allergyKeywords.filter((a: unknown) => typeof a === "string").map((a: string) => a.toLowerCase().slice(0, 30)).slice(0, 30) : [];
  const allergyFoodIds: Record<string, string> = {};
  if (body?.allergyFoodIds && typeof body.allergyFoodIds === "object")
    for (const [k, v] of Object.entries(body.allergyFoodIds).slice(0, 60)) if (foodById(k) && typeof v === "string") allergyFoodIds[k] = v.slice(0, 40);
  if (!text) return NextResponse.json({ error: "Please describe your meal." }, { status: 400 });

  // Simple, fully-understood meals ("2 roti and daal") are answered locally: no AI call, no tokens.
  let quick = confidentParse(text);
  if (quick) quick = { ...quick, ...fixGenericFruit(text, quick.items, quick.unknown) };
  if (quick) {
    noteLocal();
    return NextResponse.json({
      items: quick.items, nutrition: nutrition(quick.items), unknown: [],
      assumptions: "Matched against the local catalogue; assuming 1 serving where no quantity was given.",
      confidence: "medium", clarification: null,
      allergyWarnings: allergyHits(quick.items, allergies, allergyKeywords, allergyFoodIds), source: "fallback",
    });
  }
  const catalogue = FOODS.map((f) => `${f.id}(${f.unit})`).join(", "); // compact: ids are self-describing
  const system = `${NOT_A_DOCTOR}
Use ONLY these food_id values (unit in brackets):
${catalogue}
A plain "fruit" or "fruits" means ONE in-season fruit as its own item (right now: ${seasonalFruits().join(", ")}), NOT fruit_chaat; use fruit_chaat only when the user says fruit chaat or fruit salad.
Return strict JSON: {"meal_name":string,"items":[{"food_id":string,"portion":number}],"unknown":[string],"assumptions":string,"confidence":"low"|"medium"|"high","clarification_question":string|null}.
"portion" is the number of serving units. Map common variants and spellings to the CLOSEST catalogue item (e.g. "chest piece" -> chicken_breast, "zinger" -> burger_chicken, "cheese burger" -> burger_beef, "kinnow" -> orange). Only put a food in "unknown" if nothing in the catalogue is a reasonable match. Do not include calories.`;

  let items: MealItem[] = [];
  let unknown: string[] = [];
  let assumptions = "";
  let confidence: "low" | "medium" | "high" = "medium";
  let source: "groq" | "fallback" = "fallback";

  const ai = (await groqJSON(system, `Meal: ${text}`)) as any;
  if (ai && Array.isArray(ai.items)) {
    const valid: MealItem[] = [];
    for (const it of ai.items.slice(0, 15)) {
      const portion = Number(it?.portion);
      if (typeof it?.food_id === "string" && foodById(it.food_id) && Number.isFinite(portion) && portion > 0 && portion <= 20) {
        const ex = valid.find((v) => v.foodId === it.food_id);
        if (ex) ex.qty = Math.min(20, ex.qty + portion); else valid.push({ foodId: it.food_id, qty: Math.max(0.25, portion) });
      } else if (typeof it?.food_id === "string") unknown.push(String(it.food_id).slice(0, 40));
    }
    if (valid.length) {
      items = valid;
      source = "groq";
      if (Array.isArray(ai.unknown)) unknown.push(...ai.unknown.filter((u: unknown) => typeof u === "string").map((u: string) => u.slice(0, 40)));
      assumptions = typeof ai.assumptions === "string" ? ai.assumptions.slice(0, 200) : "";
      if (["low", "medium", "high"].includes(ai.confidence)) confidence = ai.confidence;
    }
  }
  if (source === "fallback") {
    const fb = fallbackParse(text);
    items = fb.items;
    unknown = fb.unknown;
    assumptions = "Matched against the local catalogue; assuming 1 serving where no quantity was given.";
    confidence = unknown.length || !items.length ? "low" : "medium";
  }

  // Safety net: the AI sometimes lists a catalogue food as "unknown". Re-check each unknown name against the aliases.
  if (unknown.length) {
    const still: string[] = [];
    for (const u of unknown) {
      const fb = fallbackParse(u);
      if (fb.items.length && !fb.unknown.length) {
        for (const it of fb.items) {
          const ex = items.find((x) => x.foodId === it.foodId);
          if (ex) ex.qty = Math.min(20, ex.qty + it.qty); else items.push({ ...it });
        }
      } else still.push(u);
    }
    unknown = still;
  }

  ({ items, unknown } = fixGenericFruit(text, items, unknown));

  const clarification =
    !items.length
      ? "We couldn't recognise those foods. Please add items manually from the catalogue."
      : unknown.length
        ? `We couldn't find: ${Array.from(new Set(unknown)).join(", ")}. Please pick the closest food or skip it.`
        : null;

  return NextResponse.json({
    items,
    nutrition: nutrition(items),
    unknown: Array.from(new Set(unknown)),
    assumptions,
    confidence: clarification ? "low" : confidence,
    clarification,
    allergyWarnings: allergyHits(items, allergies, allergyKeywords, allergyFoodIds),
    source,
  });
}
