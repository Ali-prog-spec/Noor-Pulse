// @ts-nocheck
import { NextResponse } from "next/server";
import { googleConfigured } from "@/lib/google";
import { resetMode } from "@/lib/mail";

export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ google: googleConfigured(), reset: resetMode() });
}
