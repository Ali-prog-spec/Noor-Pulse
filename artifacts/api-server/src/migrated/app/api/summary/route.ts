// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { groqJSON, NOT_A_DOCTOR } from "@/lib/groq";
import { sanitizeAI } from "@/lib/safety";

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const facts: string[] = (Array.isArray(body?.facts) ? body.facts : []).filter((f: unknown) => typeof f === "string").map((f: string) => f.slice(0, 200)).slice(0, 12);
  if (!facts.length) return NextResponse.json({ error: "Not enough data for a summary yet." }, { status: 400 });
  const ur = body?.locale === "ur";
  // Only the already-computed weekly facts are sent: no name, email or health profile.
  const system = `${NOT_A_DOCTOR} Write a warm, plain-language weekly summary for someone fasting in Ramadan, 3-4 short sentences${ur ? ", in natural Urdu (Urdu script)" : ""}, using ONLY the facts given. Do not add numbers or claims that are not in the facts. End with one gentle, practical suggestion for next week (food, sleep or water). No medical advice. Return JSON {"text": string}.`;
  const ai = (await groqJSON(system, facts.join("\n"), 12000, 500)) as any;
  let text = sanitizeAI(ai?.text, 700);
  // The safety filter dropped the first answer (or the AI failed): ask once more, worded differently so a cached answer isn't reused.
  if (!text) text = sanitizeAI(((await groqJSON(system, facts.join("\n") + "\n(Please word it differently.)", 12000, 500)) as any)?.text, 700);
  if (!text) return NextResponse.json({ error: "Couldn't write the summary right now." }, { status: 502 });
  return NextResponse.json({ text });
}
