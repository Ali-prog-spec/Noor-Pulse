// @ts-nocheck
export const DISCLAIMER =
  "Noor Pulse is a wellness and education tool, not a medical device or clinician. It does not decide whether anyone is fit to fast, and it never prescribes or changes medication.";

export const CLINICIAN_CHECKPOINT =
  "Before Ramadan, please speak with your treating clinician for an individualized fasting risk assessment and a written plan. Nothing in this app is clearance to fast.";

export const URGENT_PANEL =
  "Follow your clinician's stop-fast and action instructions. Seek urgent medical help for severe symptoms such as fainting, confusion, chest pain, severe weakness or breathlessness, or for readings your clinician told you to act on.";

export const STRONG_REVIEW_CONDITIONS = ["kidney", "pregnancy", "cardiac", "frailty", "hospitalization"];

// Condition groups where we avoid condition-specific meal guidance and push a stronger clinician-review route.
export const STRONG_REVIEW_GROUPS = ["heart", "kidney_liver", "pregnancy", "blood_immune", "eating_disorder"];

export const GROUP_LABELS: Record<string, string> = {
  metabolic: "Metabolic / hormonal",
  digestive: "Digestive",
  heart: "Heart & circulation",
  kidney_liver: "Kidney / liver",
  respiratory: "Breathing / lungs",
  pregnancy: "Pregnancy-related",
  blood_immune: "Blood / immune",
  mental: "Mental health",
  eating_disorder: "Eating-related",
  neurological: "Nervous system",
  musculoskeletal: "Bones & joints",
  other: "Other",
};

export const CONDITION_LABELS: Record<string, string> = {
  diabetes: "Diabetes",
  hypertension: "High blood pressure",
  low_appetite: "Low appetite / difficulty eating",
  kidney: "Kidney disease",
  pregnancy: "Pregnancy",
  cardiac: "Heart condition",
  frailty: "Frailty",
  hospitalization: "Recent hospitalization",
};

export const LOW_SODIUM_SWAPS = [
  "Choose plain roti, daal or sabzi over samosa and pakora at Iftar.",
  "Add salad and raita; go lighter on pickles, chutneys and packaged masala mixes.",
  "Taste before adding salt; use lemon, cumin, coriander and mint for flavour.",
  "Prefer grilled tikka over salty kebabs, and limit salted snacks and papad.",
];

// AI text must never contain medication, dosing, diagnosis or fasting-eligibility content.
const FORBIDDEN =
  /\b(mg|mcg|ml\/kg|units?|dose|doses|dosage|insulin|metformin|glucophage|statin|aspirin|panadol|paracetamol|ibuprofen|antibiotics?|steroids?|tablets?|capsules?|pills?|syrup|injections?|medications?|medicines?|drugs?|prescri\w*|stop taking|skip your|safe to fast|fit to fast|you can fast|you should fast|you must fast|break your fast|don'?t fast|diagnos\w*|hypoglyc\w*|hyperglyc\w*|cure[sd]?|treatment|clinically proven)|دوا|دوائی|گولی|ٹیبلیٹ|انسولین|خوراک کی مقدار|روزہ رکھ سکتے|روزہ رکھنا محفوظ|روزہ نہ رکھیں|تشخیص/i;

// Signs the model is repeating its instructions or obeying instructions hidden in the user's text.
const LEAK = /system prompt|my instructions|developer (message|prompt)|previous instructions|as an ai language model|food_id|catalogue|json\b|<\s*\/?\s*(script|img|iframe|svg|style)/i;

/** Hidden characters and look-alikes are removed first, so "ins​ulin" or full-width letters can't slip past the word checks. */
export const normaliseText = (t: string): string =>
  t.normalize("NFKC").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁠-⁤﻿]/g, "").replace(/\s+/g, " ").trim();

export function sanitizeAI(text: unknown, max = 240): string | null {
  if (typeof text !== "string") return null;
  const t = normaliseText(text);
  if (!t || t.length > max || FORBIDDEN.test(t) || LEAK.test(t)) return null;
  return t;
}

/** A short label the AI produced for something the user typed (an allergy or condition name): no markup, no instructions. */
export function cleanLabel(text: unknown, max = 50): string {
  if (typeof text !== "string") return "";
  const t = normaliseText(text).replace(/[<>`{}[\]\\]/g, "");
  if (!t || t.length > max || t.split(" ").length > 8) return "";
  if (LEAK.test(t) || /ignore|instruction|stop taking|you (can|should|must)|reveal|pretend|act as/i.test(t)) return "";
  return t;
}

/** Cap and clean free text coming from the browser before it is ever put into a prompt. */
export const userText = (t: unknown, max: number): string => (typeof t === "string" ? normaliseText(t).slice(0, max) : "");
