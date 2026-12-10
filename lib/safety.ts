export const DISCLAIMER =
  "Ramadan Sync is a wellness and education tool, not a medical device or clinician. It does not decide whether anyone is fit to fast, and it never prescribes or changes medication.";

export const CLINICIAN_CHECKPOINT =
  "Before Ramadan, please speak with your treating clinician for an individualized fasting risk assessment and a written plan. Nothing in this app is clearance to fast.";

export const URGENT_PANEL =
  "Follow your clinician's stop-fast and action instructions. Seek urgent medical help for severe symptoms such as fainting, confusion, chest pain, severe weakness or breathlessness, or for readings your clinician told you to act on.";

export const STRONG_REVIEW_CONDITIONS = ["kidney", "pregnancy", "cardiac", "frailty", "hospitalization"];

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
  /\b(mg|mcg|units?|dose|dosage|insulin|metformin|tablet|pill|medication|medicine|prescri|stop taking|skip your|safe to fast|fit to fast|you can fast|you should fast|diagnos|hypoglyc|hyperglyc)/i;

export function sanitizeAI(text: unknown, max = 240): string | null {
  if (typeof text !== "string") return null;
  const t = text.trim().replace(/\s+/g, " ");
  if (!t || t.length > max || FORBIDDEN.test(t)) return null;
  return t;
}
