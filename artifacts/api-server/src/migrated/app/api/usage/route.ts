// @ts-nocheck
import { NextResponse } from "next/server";
import { aiStats } from "@/lib/groq";

export const dynamic = "force-dynamic";

// Totals since the server started. Contains no user data.
export async function GET() {
  return NextResponse.json({ ...aiStats, totalTokens: aiStats.promptTokens + aiStats.completionTokens });
}
