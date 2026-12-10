// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { foodById } from "@/lib/foods";
import { groqJSON, NOT_A_DOCTOR } from "@/lib/groq";
import { sanitizeAI } from "@/lib/safety";
import { estimate, generatePlan, needsClinicianReview, validateProfile } from "@/lib/rules";
import type { ConditionGroup, Profile } from "@/lib/types";

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let p: Profile;
  try { p = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const errors = validateProfile(p);
  if (errors.length) return NextResponse.json({ errors }, { status: 400 });
  p = { ...p, conditions: p.conditions ?? [], allergies: p.allergies ?? [] };
  const GROUPS = ["metabolic", "digestive", "heart", "kidney_liver", "respiratory", "pregnancy", "blood_immune", "mental", "eating_disorder", "neurological", "musculoskeletal", "other"];
  p.customConditions = (Array.isArray(p.customConditions) ? p.customConditions : []).slice(0, 10).map((c) => ({
    id: String(c?.id ?? "").slice(0, 60),
    name: String(c?.name ?? "").slice(0, 80),
    nameUr: c?.nameUr ? String(c.nameUr).slice(0, 80) : undefined,
    medicalName: c?.medicalName ? String(c.medicalName).slice(0, 80) : undefined,
    summary: String(c?.summary ?? "").slice(0, 200),
    summaryUr: c?.summaryUr ? String(c.summaryUr).slice(0, 240) : undefined,
    group: (GROUPS.includes(c?.group) ? c.group : "other") as ConditionGroup,
    canonical: typeof c?.canonical === "string" ? c.canonical.slice(0, 30) : undefined,
    addedCanonical: !!c?.addedCanonical,
  }));
  p.customAllergies = (Array.isArray(p.customAllergies) ? p.customAllergies : []).slice(0, 12).map((c) => ({
    id: String(c?.id ?? "").slice(0, 40),
    name: String(c?.name ?? "").slice(0, 60),
    nameUr: c?.nameUr ? String(c.nameUr).slice(0, 60) : undefined,
    category: (["dairy", "gluten", "nuts", "egg"].includes(c?.category) ? c.category : "other") as "dairy" | "gluten" | "nuts" | "egg" | "other",
    keywords: (Array.isArray(c?.keywords) ? c.keywords : []).filter((k: unknown) => typeof k === "string").map((k: string) => k.toLowerCase().slice(0, 30)).slice(0, 6),
    severity: (["mild", "severe"].includes(c?.severity) ? c.severity : "unknown") as "mild" | "severe" | "unknown",
    foods: (Array.isArray(c?.foods) ? c.foods : []).filter((f: any) => f && typeof f.id === "string" && foodById(f.id)).slice(0, 15).map((f: any) => ({ id: f.id as string, why: typeof f.why === "string" ? f.why.slice(0, 100) : undefined })),
  }));

  const est = estimate(p);
  const plan = generatePlan(p);

  // Only coarse, non-identifying signals go to the LLM (no full health profile).
  const system = `${NOT_A_DOCTOR} Write ONE short, warm paragraph (max 45 words) introducing a person's 30-day Ramadan Sync routine. Mention Sehri/Iftar balance and local Pakistani foods. No medical advice. Return JSON {"summary": string}.`;
  const ai = (await groqJSON(system, `Goal: ${p.goal}. Diet: ${p.diet}. Meals per day usually: ${p.mealsPerDay}. Sleep: ${p.sleepHours}h.`)) as any;
  const summary =
    sanitizeAI(ai?.summary, 320) ??
    "Your plan balances a protein-and-fibre Sehri with a gentle, familiar Iftar, and adapts as you log meals and check in each day.";

  return NextResponse.json({ estimate: est, plan, summary, clinicianCheckpoint: needsClinicianReview(p), aiSource: ai?.summary ? "groq" : "fallback" });
}
