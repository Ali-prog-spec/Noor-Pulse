// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { groqJSON, noteLocal } from "@/lib/groq";
import { sanitizeAI } from "@/lib/safety";
import type { ConditionGroup, ConditionItem } from "@/lib/types";

const GROUPS: ConditionGroup[] = ["metabolic", "digestive", "heart", "kidney_liver", "respiratory", "pregnancy", "blood_immune", "mental", "eating_disorder", "neurological", "musculoskeletal", "other"];
const CANON = ["diabetes", "hypertension", "kidney", "cardiac", "pregnancy", "frailty", "low_appetite", "hospitalization"];
const GENERIC = "A health condition you described. Please discuss fasting and eating with your clinician.";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

// Fallback when the AI is unreachable: common conditions in English / Roman Urdu. Unknown text becomes a generic card.
const LOCAL: { re: RegExp; name: string; nameUr: string; med?: string; group: ConditionGroup; canonical?: string; summary: string }[] = [
  { re: /thyroid|hypothyroid|hyperthyroid|ٹھائیرائیڈ|تھائی رائیڈ/i, name: "Thyroid condition", nameUr: "تھائیرائیڈ کا مسئلہ", med: "Thyroid disorder", group: "metabolic", summary: "A condition affecting the thyroid gland, which helps regulate the body's metabolism." },
  { re: /cholesterol|lipid|کولیسٹرول/i, name: "High cholesterol", nameUr: "کولیسٹرول زیادہ", med: "Hypercholesterolaemia", group: "metabolic", summary: "Higher than recommended levels of cholesterol (a type of fat) in the blood." },
  { re: /pcos|pcod|polycystic/i, name: "PCOS", nameUr: "پی سی او ایس", med: "Polycystic ovary syndrome", group: "metabolic", summary: "A hormonal condition affecting the ovaries." },
  { re: /gerd|acid reflux|acidity|gastritis|ulcer|تیزابیت|معدے/i, name: "Acidity / reflux", nameUr: "تیزابیت / ریفلکس", med: "GERD / gastritis", group: "digestive", summary: "A digestive condition where stomach acid causes discomfort." },
  { re: /\bibs\b|irritable bowel|colitis|crohn/i, name: "Bowel condition", nameUr: "آنتوں کا مسئلہ", med: "IBS / inflammatory bowel disease", group: "digestive", summary: "A condition affecting the intestines and digestion." },
  { re: /asthma|copd|دمہ/i, name: "Asthma / breathing condition", nameUr: "دمہ / سانس کا مسئلہ", med: "Asthma / COPD", group: "respiratory", summary: "A condition that affects the airways and breathing." },
  { re: /anaemi|anemi|خون کی کمی/i, name: "Anaemia", nameUr: "خون کی کمی", med: "Anaemia", group: "blood_immune", summary: "A condition where the blood has fewer healthy red blood cells than usual." },
  { re: /fatty liver|hepatitis|liver|cirrhosis|جگر/i, name: "Liver condition", nameUr: "جگر کا مسئلہ", med: "Liver disease", group: "kidney_liver", summary: "A condition affecting the liver." },
  { re: /kidney stone|pathri|پتھری/i, name: "Kidney stones", nameUr: "گردے کی پتھری", med: "Nephrolithiasis", group: "kidney_liver", canonical: "kidney", summary: "Hard mineral deposits that form in the kidneys." },
  { re: /migraine|epilep|seizure|مرگی|migrain/i, name: "Nervous-system condition", nameUr: "اعصابی مسئلہ", med: "Migraine / epilepsy", group: "neurological", summary: "A condition affecting the nervous system." },
  { re: /arthritis|gout|osteoporo|جوڑوں/i, name: "Joint / bone condition", nameUr: "جوڑوں / ہڈیوں کا مسئلہ", med: "Arthritis / gout / osteoporosis", group: "musculoskeletal", summary: "A condition affecting the joints or bones." },
  { re: /anorexia|bulimia|binge|eating disorder/i, name: "Eating disorder", nameUr: "کھانے سے متعلق عارضہ", med: "Eating disorder", group: "eating_disorder", summary: "A condition affecting a person's relationship with eating." },
  { re: /depress|anxiety|bipolar|ڈپریشن/i, name: "Mental-health condition", nameUr: "ذہنی صحت کا مسئلہ", med: "Depression / anxiety", group: "mental", summary: "A condition affecting mood, thoughts or anxiety." },
  { re: /sugar|diabet|ذیابیطس|شوگر/i, name: "Diabetes", nameUr: "ذیابیطس", med: "Diabetes mellitus", group: "metabolic", canonical: "diabetes", summary: "A condition in which the body has difficulty managing blood sugar." },
  { re: /\bbp\b|blood pressure|hypertens|بلڈ پریشر/i, name: "High blood pressure", nameUr: "ہائی بلڈ پریشر", med: "Hypertension", group: "heart", canonical: "hypertension", summary: "A condition in which the pressure of blood in the arteries is persistently higher than normal." },
  { re: /heart|cardiac|angina|stent|bypass|دل/i, name: "Heart condition", nameUr: "دل کی بیماری", med: "Heart disease", group: "heart", canonical: "cardiac", summary: "A condition affecting the heart or blood vessels." },
  { re: /kidney|dialysis|renal|گردے/i, name: "Kidney disease", nameUr: "گردوں کی بیماری", med: "Chronic kidney disease", group: "kidney_liver", canonical: "kidney", summary: "A condition in which the kidneys do not work as well as they should." },
  { re: /pregnan|expecting|حمل|حاملہ/i, name: "Pregnancy", nameUr: "حمل", group: "pregnancy", canonical: "pregnancy", summary: "The period during which a baby develops in the womb." },
];

function localExtract(text: string): ConditionItem[] {
  const out: ConditionItem[] = [];
  for (const l of LOCAL) if (l.re.test(text)) out.push({ id: slug(l.name), name: l.name, nameUr: l.nameUr, medicalName: l.med, summary: l.summary, group: l.group, canonical: l.canonical });
  if (!out.length) {
    const name = text.replace(/\s+/g, " ").trim().slice(0, 60);
    if (name.length >= 3) out.push({ id: "other-" + slug(name), name: name.replace(/^./, (c) => c.toUpperCase()), summary: GENERIC, group: "other" });
  }
  return out;
}

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 300) : "";
  if (!text) return NextResponse.json({ error: "Please describe your health condition." }, { status: 400 });

  // A plainly named common condition ("diabetes", "high BP", "kidney disease") is matched locally: no AI call, no tokens.
  {
    const hit = LOCAL.filter((l) => l.re.test(text));
    let rest = text.toLowerCase();
    for (const l of LOCAL) rest = rest.replace(new RegExp(l.re.source, "gi"), " ");
    const left = rest.split(/[^\p{L}]+/u).filter((w) => w.length > 2 && !/^(and|aur|have|has|with|the|type|high|low|my|mujhe|hai|hain|ko|ki|ka|se|sugar|pressure)$/i.test(w));
    if (hit.length && !left.length) { noteLocal(); return NextResponse.json({ conditions: localExtract(text), source: "fallback" }); }
  }
  // Only this sentence goes to the AI: no name, no profile, no other health data.
  const system = `You help a Ramadan nutrition app understand a health condition a user describes in their own words, or by its medical name (English, Urdu, or Roman Urdu; e.g. "hypothyroidism", "thyroid ka masla", "high sugar", "GERD", "PCOS", "gout"). You are NOT a doctor: never diagnose, never recommend treatment, medication, diet, or whether anyone may fast. Only describe what the term means, in one neutral sentence.
Return strict JSON: {"conditions":[{"name":string (plain-language English name),"name_ur":string (Urdu script),"medical_name":string|null (formal medical term),"summary":string (max 22 words, neutral definition, no advice, no drug names),"summary_ur":string (same in Urdu),"group":"metabolic"|"digestive"|"heart"|"kidney_liver"|"respiratory"|"pregnancy"|"blood_immune"|"mental"|"eating_disorder"|"neurological"|"musculoskeletal"|"other","canonical":"diabetes"|"hypertension"|"kidney"|"cardiac"|"pregnancy"|"frailty"|"low_appetite"|"hospitalization"|null}]}
Set "canonical" only when the condition clearly IS one of those (e.g. "high sugar", "type 2" -> diabetes; "BP", "hypertension" -> hypertension; "heart failure", "stent" -> cardiac; "CKD", "dialysis" -> kidney). Otherwise null. Include only conditions the user actually mentioned. Return {"conditions":[]} if no health condition is mentioned.`;
  const ai = (await groqJSON(system, text, 12000, 800)) as any;

  let items: ConditionItem[] = [];
  let source: "groq" | "fallback" = "fallback";
  if (ai && Array.isArray(ai.conditions)) {
    source = "groq";
    for (const c of ai.conditions.slice(0, 6)) {
      const name = typeof c?.name === "string" ? c.name.trim().slice(0, 80) : "";
      if (!name) continue;
      const group: ConditionGroup = GROUPS.includes(c?.group) ? c.group : "other";
      const canonical = typeof c?.canonical === "string" && CANON.includes(c.canonical) ? c.canonical : undefined;
      items.push({
        id: slug(name) || "condition",
        name,
        nameUr: typeof c?.name_ur === "string" ? c.name_ur.trim().slice(0, 80) || undefined : undefined,
        medicalName: typeof c?.medical_name === "string" ? c.medical_name.trim().slice(0, 80) || undefined : undefined,
        // Summaries are definitions only: anything containing medication/dosing/fasting-eligibility wording is replaced.
        summary: sanitizeAI(c?.summary, 200) ?? GENERIC,
        summaryUr: typeof c?.summary_ur === "string" && c.summary_ur.trim().length <= 260 ? c.summary_ur.trim() : undefined,
        group,
        canonical,
      });
    }
  }
  if (source === "fallback") items = localExtract(text);
  items = items.filter((it, i) => items.findIndex((x) => x.id === it.id) === i);
  return NextResponse.json({ conditions: items, source });
}
