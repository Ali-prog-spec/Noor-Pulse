// @ts-nocheck
import { FOODS } from "./foods";
import type { MealItem } from "./types";

const NUM: Record<string, number> = { a: 1, an: 1, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, five: 5, half: 0.5, aadha: 0.5, "1/2": 0.5 };

// Deterministic fallback parser (used when Groq is unavailable or returns something invalid).
export function fallbackParse(text: string): { items: MealItem[]; unknown: string[] } {
  const segs = text
    .toLowerCase()
    .replace(/\b(at|for)\s+(sehri|suhoor|iftar|iftari)\b/g, " ")
    .split(/,|\band\b|\baur\b|\bwith\b|\+|;|\n/)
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
      for (const a of f.aliases) {
        if (new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(seg) && (!best || a.length > best.len)) best = { id: f.id, len: a.length };
      }
    }
    if (best) {
      const ex = items.find((i) => i.foodId === best!.id);
      if (ex) ex.qty += qty;
      else items.push({ foodId: best.id, qty });
    } else unknown.push(seg);
  }
  return { items, unknown };
}
