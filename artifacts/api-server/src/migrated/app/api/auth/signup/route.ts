// @ts-nocheck
import { normaliseText } from "@/lib/safety";
import { NextResponse } from "next/server";
import { sendWelcomeEmail } from "@/lib/mail";
import { createUser, MIN_PASSWORD, SESSION_COOKIE, signSession } from "@/lib/auth";
import { clientIp, rateLimitShared, tooMany } from "@/lib/ratelimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const lim = await rateLimitShared(`signup:${clientIp(req)}`, 10, 60 * 60_000);
    if (!lim.ok) return tooMany(lim.retryAfter);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const name = typeof body?.name === "string" ? normaliseText(String(body.name)).replace(/[<>]/g, "").slice(0, 80) : "";
    const email = typeof body?.email === "string" ? body.email.trim().slice(0, 254) : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < MIN_PASSWORD || password.length > 200) {
      return NextResponse.json({ error: "Password must be at least 8 characters long." }, { status: 400 });
    }

    const user = await createUser(name, email, password);
    await sendWelcomeEmail(user.email, user.name); // best effort; never blocks sign-up
    const token = signSession(user.id);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (err: any) {
    if (err?.message === "EMAIL_EXISTS") {
      return NextResponse.json({ error: "An account with this email already exists. Please sign in." }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create account. Please try again." }, { status: 500 });
  }
}
