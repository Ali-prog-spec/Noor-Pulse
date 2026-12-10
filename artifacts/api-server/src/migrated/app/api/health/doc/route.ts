// @ts-nocheck
import { NextResponse } from "next/server";
import { aiLimit } from "@/lib/ratelimit";
import { groqVisionJSON } from "@/lib/groq";

const MAX_DATA_URL = 3_500_000;
// The document's own wording (drug names, doses as written) is allowed through; advice to the user is not.
const ADVICE = /(stop taking|stop your|skip (your|the|a) |you (can|should|may|must|need to) (fast|stop|skip|take|increase|reduce|change|double|delay)|safe to fast|fit to fast|ok(ay)? to fast|increase (the|your) dose|decrease (the|your) dose|double (the|your) dose|instead of (your|the) (medicine|medication))/i;
const clean = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim().replace(/\s+/g, " ");
  return t && t.length <= max && !ADVICE.test(t) ? t : null;
};

export async function POST(req: Request) {
  const limited = aiLimit(req);
  if (limited) return limited;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const image = typeof body?.image === "string" ? body.image : "";
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_DATA_URL)
    return NextResponse.json({ error: "Please choose a clear JPG, PNG or WebP photo of the page." }, { status: 400 });
  const ur = body?.locale === "ur";

  const system = `You help a patient read a medical document (doctor's prescription, lab report or doctor's notes) in plain language. You are not a doctor.
Rules: copy names and written directions EXACTLY as printed; never invent anything that is not on the page. Never tell the patient to start, stop, skip, delay, change or double anything, never judge whether results are good or bad, never say whether they can fast. "purpose" = what that medicine or test is generally used for, in one short plain sentence.${ur ? " Write purpose, notes and questions in simple Urdu script; keep medicine names and written directions as printed." : ""}
Return strict JSON: {"readable":boolean,"kind":"prescription"|"lab_report"|"doctor_notes"|"other","title":string,"items":[{"name":string,"written":string,"purpose":string}],"notes":[string],"questions":[string]}.
items = each medicine (name, and "written" = strength/how often/how long/when exactly as printed) or each lab test ("written" = value and reference range as printed). Max 8 items. "notes" = other things the document says, copied briefly (max 4). "questions" = 2-3 useful questions to ask the clinician about taking these during Ramadan fasting. If the image is not a readable medical document set readable false and items [].`;

  const { data, wait } = await groqVisionJSON(system, "Read this document and explain it in plain language.", image, 40000, 900);
  if (wait) return NextResponse.json({ error: "busy", wait }, { status: 429, headers: { "Retry-After": String(wait) } });
  const ai = data as any;
  if (!ai || typeof ai !== "object") return NextResponse.json({ error: "Couldn't read the document right now. Try a clearer, well-lit photo." }, { status: 502 });
  if (ai.readable === false) return NextResponse.json({ unreadable: true });

  const items = (Array.isArray(ai.items) ? ai.items : []).slice(0, 8).map((it: any) => ({
    name: clean(it?.name, 80) ?? "",
    written: clean(it?.written, 160) ?? "",
    purpose: clean(it?.purpose, 200) ?? "",
  })).filter((it: { name: string }) => it.name);
  const list = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v : []).map((x) => clean(x, max)).filter((x): x is string => !!x).slice(0, n);
  const kind = ["prescription", "lab_report", "doctor_notes", "other"].includes(ai.kind) ? ai.kind : "other";
  const notes = list(ai.notes, 4, 220), questions = list(ai.questions, 3, 200);
  if (!items.length && !notes.length) return NextResponse.json({ unreadable: true });
  return NextResponse.json({ kind, title: clean(ai.title, 80) ?? "", items, notes, questions });
}
