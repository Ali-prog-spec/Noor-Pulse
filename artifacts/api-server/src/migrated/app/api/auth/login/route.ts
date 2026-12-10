// @ts-nocheck
import { NextResponse } from "next/server";
import { findUserByEmail, SESSION_COOKIE, signSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit, tooMany } from "@/lib/ratelimit";

// Verified against when the email is unknown, so response time doesn't reveal whether an account exists.
const DUMMY_HASH = "00000000000000000000000000000000:" + "0".repeat(128);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const ip = rateLimit(`login-ip:${clientIp(req)}`, 30, 15 * 60_000);
    const em = rateLimit(`login:${clientIp(req)}:${email.toLowerCase()}`, 8, 15 * 60_000);
    if (!ip.ok || !em.ok) return tooMany(Math.max(ip.retryAfter, em.retryAfter));

    const stored = await findUserByEmail(email);
    const valid = stored ? !stored.passwordHash.startsWith("google:") && verifyPassword(password, stored.passwordHash) : (verifyPassword(password, DUMMY_HASH), false);
    if (!stored || !valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const user = { id: stored.id, name: stored.name, email: stored.email, createdAt: stored.createdAt };
    const token = signSession(user.id);
    const res = NextResponse.json({ user }, { status: 200 });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Could not sign in. Please try again." }, { status: 500 });
  }
}
