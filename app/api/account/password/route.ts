import { NextResponse } from "next/server";
import { getSessionUser, getStoredUserById, setPassword, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const user = getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const stored = getStoredUserById(user.id);
  if (!stored || typeof b?.current !== "string" || !verifyPassword(b.current, stored.passwordHash))
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
  if (typeof b?.next !== "string" || b.next.length < 6) return NextResponse.json({ error: "New password must be at least 6 characters." }, { status: 400 });
  setPassword(user.id, b.next);
  return NextResponse.json({ ok: true });
}
