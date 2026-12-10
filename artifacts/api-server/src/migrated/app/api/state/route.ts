// @ts-nocheck
import { NextResponse } from "next/server";
import { clearUserState, getSessionUser, getUserState, saveUserState } from "@/lib/auth";

export const dynamic = "force-dynamic";
const MAX = 1_500_000; // ~1.5 MB

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json((await getUserState(user.id)) ?? { state: null, updatedAt: 0 });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const text = await req.text();
  if (text.length > MAX) return NextResponse.json({ error: "Too large" }, { status: 413 });
  let body: any;
  try { body = JSON.parse(text); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const st = body?.state;
  if (!st || typeof st !== "object" || Array.isArray(st)) return NextResponse.json({ error: "Invalid state" }, { status: 400 });
  await saveUserState(user.id, st);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  await clearUserState(user.id);
  return NextResponse.json({ ok: true });
}
