// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { FOODS, foodById } from "@/lib/foods";
import { groqJSON, noteLocal } from "@/lib/groq";
import type { AllergyItem } from "@/lib/types";

const CATS = ["dairy", "gluten", "nuts", "egg", "other"] as const;

// Local fallback when Groq is unavailable: known allergen words (English / Roman Urdu) + generic "other".
const KNOWN: { re: RegExp; name: string; nameUr: string; category: AllergyItem["category"]; keywords: string[] }[] = [
  { re: /\b(milk|dairy|lactose|doodh|dahi|yogh?urt|cheese|paneer|butter|cream|lassi)\b|دودھ|دہی/i, name: "Dairy / milk", nameUr: "دودھ اور دودھ سے بنی اشیاء", category: "dairy", keywords: ["milk", "dahi", "lassi", "raita", "kheer"] },
  { re: /\b(gluten|wheat|atta|flour|maida|bread|celiac|coeliac)\b|گندم|آٹا/i, name: "Gluten / wheat", nameUr: "گلوٹن / گندم", category: "gluten", keywords: ["roti", "paratha", "naan"] },
  { re: /\b(nuts?|almonds?|badam|cashews?|walnuts?|pistachios?|peanuts?|moongphali)\b|بادام|مونگ پھلی/i, name: "Nuts", nameUr: "گری دار میوے", category: "nuts", keywords: ["almond", "badam"] },
  { re: /\b(eggs?|anda|anday)\b|انڈا|انڈے|انڈ/i, name: "Egg", nameUr: "انڈا", category: "egg", keywords: ["egg", "omelette"] },
  { re: /\b(fish|machli|machhli)\b|مچھلی/i, name: "Fish", nameUr: "مچھلی", category: "other", keywords: ["fish", "machli"] },
  { re: /\b(shellfish|shrimp|prawns?|jhinga)\b|جھینگ/i, name: "Shellfish", nameUr: "جھینگے", category: "other", keywords: ["shrimp", "prawn", "jhinga"] },
];

// Fallback knowledge (used only when the AI is unreachable): allergen word -> catalogue food ids that usually contain it.
const LOCAL_FOODS: Record<string, { id: string; why: string }[]> = {
  sesame: [{ id: "naan", why: "Naan is often topped with sesame seeds" }],
  til: [{ id: "naan", why: "Naan is often topped with sesame seeds" }],
};
const FALLBACK_FOODS = (name: string) => LOCAL_FOODS[name.toLowerCase().trim()] ?? [];

function localKnown(text: string): AllergyItem[] {
  const out: AllergyItem[] = [];
  for (const k of KNOWN) if (k.re.test(text)) {
    // Dishes in the catalogue tagged with this allergen, so the card can list what will be skipped.
    const foods = k.category === "other" ? [] : FOODS.filter((f) => f.tags.includes(k.category)).map((f) => ({ id: f.id, why: `Contains ${k.name.toLowerCase()}` }));
    out.push({ id: k.category === "other" ? "o-" + k.name.toLowerCase() : k.category, name: k.name, nameUr: k.nameUr, category: k.category, keywords: k.keywords, severity: "unknown", foods });
  }
  return out;
}

// Used only when the AI is unreachable: known allergens plus a best-effort card for every other listed word.
function localExtract(text: string): AllergyItem[] {
  const out: AllergyItem[] = localKnown(text);
  // Anything else the user listed becomes an "other" card with the word itself as the keyword.
  const stop = /^(i|am|is|are|allergic|allergy|allergies|to|and|aur|or|with|have|has|a|an|the|my|me|get|rash|from|intolerant|intolerance|cant|can't|cannot|eat|no|not|any|also|mujhe|hai|ko|se)$/i;
  for (const part of text.split(/[,;\n]|\band\b|\baur\b|،/i)) {
    const words = part.trim().split(/\s+/).filter((w) => w && !stop.test(w) && /^[\p{L}-]+$/u.test(w));
    const phrase = words.join(" ").toLowerCase();
    if (phrase.length >= 3 && phrase.length <= 40 && !KNOWN.some((k) => k.re.test(phrase))) {
      out.push({ id: "o-" + phrase, name: phrase.replace(/^./, (c) => c.toUpperCase()), category: "other", keywords: [words[words.length - 1].toLowerCase()], severity: "unknown", foods: FALLBACK_FOODS(phrase) });
    }
  }
  return out;
}

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 300) : "";
  if (!text) return NextResponse.json({ error: "Please describe your allergies." }, { status: 400 });

  // Common allergens named plainly ("milk, egg, gluten") are handled locally: no AI call, no tokens.
  {
    const known = localKnown(text);
    const stop = /^(i|am|is|are|allergic|allergy|allergies|to|and|aur|or|with|have|has|a|an|the|my|me|from|intolerant|intolerance|cant|can't|cannot|eat|no|not|any|also|mujhe|hai|ko|se|hain|ki|ka)$/i;
    let rest = text.toLowerCase();
    for (const k of KNOWN) rest = rest.replace(new RegExp(k.re.source, "gi"), " ");
    const leftover = rest.split(/[^\p{L}]+/u).filter((w) => w && !stop.test(w));
    if (known.length && !leftover.length) { noteLocal(); return NextResponse.json({ allergies: known, source: "fallback" }); }
  }
  // Only the allergy sentence is sent to the AI: no name, no profile, no health history.
  const catalogue = FOODS.map((f) => f.id).join(", ");
  const system = `You analyse a user's note about food allergies, intolerances or exclusions (English, Urdu, or Roman Urdu). The note may name an ALLERGEN (e.g. "sesame", "soy", "mustard", "gluten") or a FOOD. You are NOT a doctor: never give medical advice, diagnosis or treatment. Only include things the user actually mentioned.
For each allergy decide which dishes from THIS catalogue (ids) contain it or commonly contain it (as an ingredient, topping, or typical preparation; when plausible, include it: it is safer to exclude too much than too little):
${catalogue}
Return strict JSON: {"allergies":[{"name":string (short English label),"name_ur":string (same in Urdu script),"category":"dairy"|"gluten"|"nuts"|"egg"|"other","keywords":[1-4 lowercase English food words, include common Pakistani names],"severity":"mild"|"severe"|"unknown","foods":[{"id":"<catalogue id>","why":"<max 12 words, e.g. Naan is often topped with sesame seeds>"}]}]}
"foods" may only use ids from the catalogue above; use [] if none apply. Use "severe" only if the user says so. Peanuts and tree nuts are category "nuts". Return {"allergies":[]} only if no allergen or food is mentioned.
Example (Urdu script): "مجھے انڈے اور مچھلی سے الرجی ہے" -> {"allergies":[{"name":"Egg","name_ur":"انڈا","category":"egg","keywords":["egg","anda"],"severity":"unknown","foods":[{"id":"omelette","why":"Made from eggs"},{"id":"egg_boiled","why":"It is an egg"}]},{"name":"Fish","name_ur":"مچھلی","category":"other","keywords":["fish","machli"],"severity":"unknown","foods":[]}]}`;
  const ai = (await groqJSON(system, text, 12000, 800)) as any;

  let items: AllergyItem[] = [];
  let source: "groq" | "fallback" = "fallback";
  if (ai && Array.isArray(ai.allergies)) {
    for (const a of ai.allergies.slice(0, 10)) {
      const name = typeof a?.name === "string" ? a.name.trim().slice(0, 50) : "";
      if (!name) continue;
      const category = (CATS as readonly string[]).includes(a?.category) ? a.category : "other";
      const keywords = (Array.isArray(a?.keywords) ? a.keywords : []).filter((k: unknown) => typeof k === "string").map((k: string) => k.toLowerCase().trim().slice(0, 30)).filter((k: string) => k.length >= 3).slice(0, 4);
      items.push({
        id: `${category}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 50),
        name,
        nameUr: typeof a?.name_ur === "string" ? a.name_ur.trim().slice(0, 50) || undefined : undefined,
        category,
        keywords: keywords.length ? keywords : [name.toLowerCase().split(/\s+/).pop()!],
        severity: a?.severity === "severe" || a?.severity === "mild" ? a.severity : "unknown",
        foods: (Array.isArray(a?.foods) ? a.foods : [])
          .filter((f: any) => f && typeof f.id === "string" && foodById(f.id))
          .slice(0, 15)
          .map((f: any) => ({ id: f.id as string, why: typeof f.why === "string" ? f.why.trim().slice(0, 100) : undefined })),
      });
    }
    if (items.length) source = "groq";
    else items = localKnown(text); // AI found nothing: only trust exact known allergen words, never guess
    if (Array.isArray(ai.allergies)) source = items.length || ai.allergies.length === 0 ? "groq" : "fallback";
  }
  if (source === "fallback") items = localExtract(text);
  // de-duplicate by id
  items = items.filter((it, i) => items.findIndex((x) => x.id === it.id) === i);
  return NextResponse.json({ allergies: items, source });
}
