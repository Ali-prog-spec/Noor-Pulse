// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { groqJSON, NOT_A_DOCTOR } from "@/lib/groq";
import { sanitizeAI } from "@/lib/safety";
import { adaptRules } from "@/lib/rules";
import type { CheckIn } from "@/lib/types";

const clamp = (n: unknown, lo: number, hi: number, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d);

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const day = clamp(body?.day, 1, 30, 1);
  const checkins: CheckIn[] = (Array.isArray(body?.checkins) ? body.checkins : []).slice(0, 40).map((c: any) => ({
    day: clamp(c?.day, 1, 30, 1),
    energy: clamp(c?.energy, 1, 5, 3),
    appetite: clamp(c?.appetite, 1, 5, 3),
    sleep: clamp(c?.sleep, 0, 14, 7),
    glasses: clamp(c?.glasses, 0, 30, 0),
    symptoms: "",
    missedSehri: !!c?.missedSehri,
  }));

  const result = adaptRules(day, checkins);

  // Rules decide WHAT changes; Groq only rephrases the reason, and is rejected if unsafe.
  // Opt-in (AI_REWORD=1): the rules already write clear reasons, so by default no AI call is made here.
  if (result.adjustments.length && process.env.AI_REWORD === "1") {
    const system = `${NOT_A_DOCTOR} Rewrite each "reason" in one friendly sentence (max 30 words), keeping the same meaning and no new advice. Return JSON {"reasons":[string,...]} in the same order.`;
    const ai = (await groqJSON(system, JSON.stringify(result.adjustments.map((a) => a.reason)))) as any;
    if (ai && Array.isArray(ai.reasons) && ai.reasons.length === result.adjustments.length) {
      result.adjustments.forEach((a, i) => {
        if (a.ruleId === "persistent_low_appetite") return; // keep the professional-advice wording verbatim
        const safe = sanitizeAI(ai.reasons[i], 200);
        if (safe) a.reason = safe;
      });
    }
  }
  return NextResponse.json(result);
}
