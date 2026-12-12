// @ts-nocheck
import { NextResponse } from "next/server";
import { sanitizeProfile, estimate, needsClinicianReview, needsStrongReview, validateProfile } from "@/lib/rules";
import type { Profile } from "@/lib/types";

export async function POST(req: Request) {
  let p: Partial<Profile>;
  try { p = sanitizeProfile(await req.json()); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const errors = validateProfile(p);
  if (errors.length) return NextResponse.json({ errors }, { status: 400 });
  const full = { ...p, conditions: p.conditions ?? [], allergies: p.allergies ?? [] } as Profile;
  return NextResponse.json({
    estimate: estimate(full),
    clinicianCheckpoint: needsClinicianReview(full),
    strongReview: needsStrongReview(full),
  });
}
