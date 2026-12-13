// @ts-nocheck
import { NextResponse } from "next/server";
import { findUserByEmail, SESSION_COOKIE, signSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimitShared, tooMany } from "@/lib/ratelimit";

// Verified against when the email is unknown, so response time doesn't reveal whether an account exists.
const DUMMY_HASH = "00000000000000000000000000000000:" + "0".repeat(128);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    // Bounded inputs: a huge password or email must never reach the (deliberately slow) password hash or the database.
    if (email.length > 254 || password.length > 200) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });

    const ip = await rateLimitShared(`login-ip:${clientIp(req)}`, 30, 15 * 60_000);
    const em = await rateLimitShared(`login:${clientIp(req)}:${email.toLowerCase()}`, 8, 15 * 60_000);
    const acct = await rateLimitShared(`login-acct:${email.toLowerCase().slice(0, 254)}`, 25, 15 * 60_000); // spreading guesses over many IPs still hits this cap
    if (!ip.ok || !em.ok || !acct.ok) return tooMany(Math.max(ip.retryAfter, em.retryAfter, acct.retryAfter));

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
