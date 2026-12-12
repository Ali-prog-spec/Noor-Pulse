import { UR } from "./i18n/index";
import type { Food } from "./foods";
import type { Adjustment } from "./types";

export type Locale = "en" | "ur";
export type TFn = (key: string, vars?: Record<string, string | number>) => string;

// Short keys used by nav / headings (kept for backwards compatibility).
const SHORT: Record<string, { en: string; ur: string }> = {
  home: { en: "Today", ur: "آج" },
  ask: { en: "Ask Noor", ur: "نور سے پوچھیں" },
  log: { en: "Log meal", ur: "کھانا درج کریں" },
  grocery: { en: "Grocery", ur: "گروسری" },
  checkin: { en: "Check-in", ur: "روزانہ جائزہ" },
  health: { en: "Health", ur: "صحت" },
  progress: { en: "Progress", ur: "پیش رفت" },
  settings: { en: "Settings", ur: "ترتیبات" },
  sehri: { en: "Sehri", ur: "سحری" },
  iftar: { en: "Iftar", ur: "افطار" },
  day: { en: "Day", ur: "دن" },
  energy: { en: "Energy", ur: "توانائی" },
  appetite: { en: "Appetite", ur: "بھوک" },
  sleep: { en: "Sleep (hours)", ur: "نیند (گھنٹے)" },
  hydration: { en: "Hydration slots", ur: "پانی پینے کے اوقات" },
};

/** t("English text", {var}) → Urdu when locale is "ur", otherwise the English text. {name} placeholders are filled. */
export function makeT(locale: Locale): TFn {
  return (key, vars) => {
    let out = SHORT[key]?.[locale] ?? (locale === "ur" ? UR[key] ?? key : key);
    if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
    return out;
  };
}

const UNIT_UR: Record<string, string> = {
  piece: "عدد", cup: "پیالی", bowl: "پیالہ", glass: "گلاس", serving: "حصہ", "4 pieces": "4 عدد", "handful (~10)": "مٹھی بھر (~10)", slice: "سلائس", scoop: "سکوپ", pack: "پیکٹ", "6 pieces": "6 عدد", "handful (~25 g)": "مٹھی بھر (~25 گرام)",
};
export const foodLabel = (f: Food | undefined, id: string, locale: Locale) => (f ? (locale === "ur" ? f.urdu : f.name) : id);
export const unitLabel = (unit: string, locale: Locale) => (locale === "ur" ? UNIT_UR[unit] ?? unit : unit);

// Adjustment texts come from deterministic rules (English). In Urdu we render from templates by rule id.
export function adjText(a: Adjustment, t: TFn, locale: Locale): { change: string; reason: string } {
  if (locale !== "ur" || a.ruleId === "ask_noor" || a.ruleId === "ask_rotate" || a.ruleId === "period_switch") return { change: a.change, reason: a.reason };
  const h = a.params?.hours ?? "";
  return { change: t(`adj.${a.ruleId}.change`), reason: t(`adj.${a.ruleId}.reason`, { hours: h }) };
}
