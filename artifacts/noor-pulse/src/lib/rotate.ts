import { foodById } from "./foods";
import type { MealItem, PlanDay } from "./types";

export type Move = { foodId: string; qty: number; slot: "sehri" | "iftar"; toDay: number; outId: string; outQty: number };

const kcalOf = (i: MealItem) => (foodById(i.foodId)?.kcal ?? 0) * i.qty;

/**
 * When someone swaps a dish for another today ("karahi instead of biryani"), the dish they skipped is not lost:
 * it moves to a later day's same meal, replacing the dish there that is most like what they chose instead. Variety and the
 * overall mix of the month stay about the same, and the grocery list follows. Only option 1 (the one the grocery list uses) is touched.
 */
export function planRotation(plan: PlanDay[], today: number, removed: string[], added: string[], slots: ("sehri" | "iftar")[], skipDays: number[] = []): Move[] {
  const day = plan.find((d) => d.day === today);
  if (!day || !removed.length || !added.length) return [];
  const addedNonveg = added.some((a) => foodById(a)?.tags.includes("nonveg"));
  const moves: Move[] = [];
  const taken = new Set<string>();
  for (const slot of slots) {
    const todays = day[slot][0] ?? [];
    for (const r of removed) {
      const item = todays.find((i) => i.foodId === r);
      if (!item) continue;
      const rk = kcalOf(item);
      for (let d = today + 2; d <= 30; d++) {
        const pd = plan.find((x) => x.day === d);
        if (!pd || skipDays.includes(d) || taken.has(`${d}-${slot}`)) continue;
        const opt = pd[slot][0] ?? [];
        // never place the dish near another day that already has it
        if ([d - 1, d, d + 1].some((x) => (plan.find((y) => y.day === x)?.[slot][0] ?? []).some((i) => i.foodId === r))) continue;
        const mains = opt.filter((i) => kcalOf(i) >= 150 && i.foodId !== r);
        const like = addedNonveg ? mains.filter((i) => foodById(i.foodId)?.tags.includes("nonveg")) : mains;
        const out = (like.length ? like : mains).sort((a, b) => Math.abs(kcalOf(a) - rk) - Math.abs(kcalOf(b) - rk))[0];
        if (!out) continue;
        moves.push({ foodId: r, qty: item.qty, slot, toDay: d, outId: out.foodId, outQty: out.qty });
        taken.add(`${d}-${slot}`);
        break;
      }
    }
  }
  return moves;
}

export function applyMoves(plan: PlanDay[], moves: Move[], label: (id: string) => string): PlanDay[] {
  if (!moves.length) return plan;
  return plan.map((d) => {
    const mine = moves.filter((m) => m.toDay === d.day);
    if (!mine.length) return d;
    let next = { ...d, adjustments: [...d.adjustments] } as PlanDay;
    for (const m of mine) {
      const opt = (next[m.slot][0] ?? []).map((i) => (i.foodId === m.outId ? { foodId: m.foodId, qty: m.qty } : i));
      next = { ...next, [m.slot]: [opt, ...next[m.slot].slice(1)] } as PlanDay;
      next.adjustments.push({ day: d.day, ruleId: "ask_rotate", change: `${label(m.foodId)} moved here (${m.slot})`, reason: `You swapped ${label(m.foodId)} out on an earlier day, so it was moved here in place of ${label(m.outId)} to keep your plan varied.` });
    }
    return next;
  });
}
