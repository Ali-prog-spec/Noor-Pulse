// @ts-nocheck
import { NextResponse } from "next/server";
import { consumeResetCode, findUserByEmail, MIN_PASSWORD, SESSION_COOKIE, setPassword, signSession } from "@/lib/auth";
import { clientIp, rateLimitShared, tooMany } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    const ip = await rateLimitShared(`reset-ip:${clientIp(req)}`, 10, 15 * 60_000);
    if (!ip.ok) return tooMany(ip.retryAfter);
    if (!email || !/^\d{6}$/.test(code)) return NextResponse.json({ error: "Email and 6-digit reset code are required." }, { status: 400 });
    if (newPassword.length < MIN_PASSWORD || newPassword.length > 200) {
      return NextResponse.json({ error: "New password must be at least 8 characters long." }, { status: 400 });
    }
    // The code is single-use, expires in 10 minutes and allows 5 wrong guesses in total.
    const stored = await findUserByEmail(email);
    if (!(await consumeResetCode(email, code)) || !stored) return NextResponse.json({ error: "Invalid or expired reset code." }, { status: 400 });

    await setPassword(stored.id, newPassword);
    const user = { id: stored.id, name: stored.name, email: stored.email, createdAt: stored.createdAt };
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, signSession(user.id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" });
    return res;
  } catch {
    return NextResponse.json({ error: "Could not reset password." }, { status: 500 });
  }
}
