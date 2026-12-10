// @ts-nocheck
import { NextResponse } from "next/server";
import { clientIp, rateLimit, tooMany } from "@/lib/ratelimit";
import { MIN_PASSWORD, getSessionUser, getStoredUserById, setPassword, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const lim = rateLimit(`pw:${user.id}`, 8, 15 * 60_000);
  if (!lim.ok) return tooMany(lim.retryAfter);
  const b = await req.json().catch(() => ({}));
  const stored = await getStoredUserById(user.id);
  if (!stored || typeof b?.current !== "string" || !verifyPassword(b.current, stored.passwordHash))
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
  if (typeof b?.next !== "string" || b.next.length < MIN_PASSWORD || b.next.length > 200) return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
  await setPassword(user.id, b.next);
  return NextResponse.json({ ok: true });
}
