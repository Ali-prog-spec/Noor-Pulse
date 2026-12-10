// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { FOODS, foodById } from "@/lib/foods";
import { groqVisionJSON, NOT_A_DOCTOR } from "@/lib/groq";
import { sanitizeAI } from "@/lib/safety";
import type { MealItem } from "@/lib/types";

const MAX_DATA_URL = 2_500_000; // ~1.8 MB image; the client downsizes before sending

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const image = typeof body?.image === "string" ? body.image : "";
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_DATA_URL)
    return NextResponse.json({ error: "Please choose a JPG, PNG or WebP photo." }, { status: 400 });
  const ur = body?.locale === "ur";

  const catalogue = FOODS.map((f) => `${f.id}=${f.name} (${f.unit})`).join("\n"); // compact: the free tier allows only ~8k tokens a minute
  const system = `${NOT_A_DOCTOR}
You look at a photo of a meal (usually Pakistani food) and identify what is on the plate. Use ONLY these food_id values:
${catalogue}
Return strict JSON: {"is_food":boolean,"dish":string,"dish_ur":string,"items":[{"food_id":string,"portion":number}],"unknown":[string],"assumptions":string,"confidence":"low"|"medium"|"high"}.
"dish" = a short natural name for the whole meal, e.g. "daal chawal", "chicken biryani with raita". "dish_ur" = the same in Urdu script.
"portion" = number of serving units for each item (cups, bowls, pieces) judged from the portion size visible on the plate or bowl; use 0.5 steps and be realistic, not generous. Map to the CLOSEST catalogue item; put a visible food in "unknown" only if nothing fits. "assumptions" = one short sentence on how you judged the quantity (e.g. "plate looks like 1 cup rice and 1 bowl daal"). If the image is not food, set is_food false and items []. Do not include calories.`;

  const { data, wait } = await groqVisionJSON(system, "Identify this meal and estimate the quantities.", image);
  if (wait) return NextResponse.json({ error: "busy", wait }, { status: 429, headers: { "Retry-After": String(wait) } });
  const ai = data as any;
  if (!ai || typeof ai !== "object") return NextResponse.json({ error: "Couldn't read the photo right now. You can type the meal instead." }, { status: 502 });
  if (ai.is_food === false) return NextResponse.json({ notFood: true, items: [], unknown: [], dish: "", assumptions: "", confidence: "low" });

  const items: MealItem[] = [];
  const unknown: string[] = [];
  for (const it of (Array.isArray(ai.items) ? ai.items : []).slice(0, 12)) {
    const portion = Number(it?.portion);
    if (typeof it?.food_id === "string" && foodById(it.food_id) && Number.isFinite(portion) && portion > 0 && portion <= 12) {
      const q = Math.max(0.25, Math.round(portion * 4) / 4);
      const ex = items.find((x) => x.foodId === it.food_id);
      if (ex) ex.qty += q; else items.push({ foodId: it.food_id, qty: q });
    }
  }
  if (Array.isArray(ai.unknown)) unknown.push(...ai.unknown.filter((u: unknown) => typeof u === "string").map((u: string) => u.slice(0, 40)).slice(0, 6));
  const dish = sanitizeAI(ur ? ai.dish_ur || ai.dish : ai.dish, 80) ?? "";
  const assumptions = sanitizeAI(ai.assumptions, 200) ?? "";
  const confidence = ["low", "medium", "high"].includes(ai.confidence) ? ai.confidence : "medium";
  return NextResponse.json({ items, unknown, dish, assumptions, confidence, notFood: false });
}
