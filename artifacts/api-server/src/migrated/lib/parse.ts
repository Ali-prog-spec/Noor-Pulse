// @ts-nocheck
import { FOODS } from "./foods";
import type { MealItem } from "./types";

const NUM: Record<string, number> = { a: 1, an: 1, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, five: 5, half: 0.5, aadha: 0.5, "1/2": 0.5, "ایک": 1, "دو": 2, "تین": 3, "چار": 4, "پانچ": 5, "آدھا": 0.5, "آدھی": 0.5 };
// Unicode-aware word match, so Urdu-script names (from voice typing) work too. \b does not understand Urdu letters.
const aliasRe = (a: string) => new RegExp(`(?<![\\p{L}\\d])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "u");
const aliasesOf = (f: { aliases: string[]; urdu?: string }) => [...f.aliases, ...(f.urdu ? f.urdu.split(/\s*\/\s*/).filter(Boolean) : [])];

// Deterministic fallback parser (used when Groq is unavailable or returns something invalid).
export function fallbackParse(text: string): { items: MealItem[]; unknown: string[] } {
  const segs = text
    .toLowerCase()
    .replace(/\b(at|for)\s+(sehri|suhoor|iftar|iftari)\b/g, " ")
    .split(/,|،|\band\b|\baur\b|\bwith\b|(?<![\p{L}])اور(?![\p{L}])|\+|;|\n/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const items: MealItem[] = [];
  const unknown: string[] = [];
  for (const seg of segs) {
    let qty = 1;
    const m = seg.match(/(\d+(?:\.\d+)?(?:\/\d+)?)/);
    if (m) qty = m[1].includes("/") ? 0.5 : parseFloat(m[1]);
    else {
      for (const w of seg.split(/\s+/)) if (w in NUM) { qty = NUM[w]; break; }
    }
    let best: { id: string; len: number } | null = null;
    for (const f of FOODS) {
      for (const a of aliasesOf(f)) {
        if (aliasRe(a).test(seg) && (!best || a.length > best.len)) best = { id: f.id, len: a.length };
      }
    }
    if (best) {
      const ex = items.find((i) => i.foodId === best!.id);
      if (ex) ex.qty += qty;
      else items.push({ foodId: best.id, qty });
    } else unknown.push(seg.slice(0, 40));
  }
  // A typo or a joke ("99999 roti") must not become a huge portion: keep every quantity within a believable range.
  for (const i of items) i.qty = Math.min(20, Math.max(0.25, Number.isFinite(i.qty) ? Math.round(i.qty * 4) / 4 : 1));
  return { items, unknown: unknown.slice(0, 8) };
}

const FILLER = new Set(["a", "an", "the", "of", "my", "some", "i", "had", "ate", "eat", "have", "took", "at", "for", "in", "with", "and", "aur", "ek", "do", "teen", "char", "half", "aadha", "bowl", "bowls", "cup", "cups", "plate", "plates", "piece", "pieces", "glass", "glasses", "slice", "slices", "serving", "servings", "small", "medium", "large", "big", "little", "sehri", "suhoor", "iftar", "iftari", "today", "just", "only", "then", "also", "one", "two", "three", "four", "five", "ka", "ki", "ke", "se", "ne", "kha", "khaya", "khayi", "liya", "اور", "ایک", "دو", "تین", "چار", "پانچ", "آدھا", "آدھی", "کھایا", "کھائی", "میں", "نے", "کا", "کی", "کے", "پیالہ", "گلاس", "پلیٹ", "ٹکڑا", "ٹکڑے", "کپ"]);

/** Only when every word is understood (food names, numbers, units, filler): then no AI call is needed. Otherwise null. */
export function confidentParse(text: string): { items: MealItem[]; unknown: string[] } | null {
  const fb = fallbackParse(text);
  if (!fb.items.length || fb.unknown.length) return null;
  let rest = " " + text.toLowerCase().replace(/\d+(?:[./]\d+)?/g, " ") + " ";
  const aliases = FOODS.filter((f) => fb.items.some((i) => i.foodId === f.id)).flatMap(aliasesOf).sort((a, b) => b.length - a.length);
  for (const a of aliases) rest = rest.split(aliasRe(a)).join(" ");
  const left = rest.split(/[^\p{L}']+/u).filter((w) => w && !FILLER.has(w));
  return left.length ? null : fb;
}
