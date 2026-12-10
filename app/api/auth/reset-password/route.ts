import { NextResponse } from "next/server";
import { findUserByEmail, SESSION_COOKIE, setPassword, signSession, verifyResetToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const resetToken = typeof body?.resetToken === "string" ? body.resetToken : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    if (!email || !code || !resetToken) {
      return NextResponse.json({ error: "Email and 6-digit reset code are required." }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "New password must be at least 6 characters long." }, { status: 400 });
    }
    if (!verifyResetToken(resetToken, email, code)) {
      return NextResponse.json({ error: "Invalid or expired reset code." }, { status: 400 });
    }

    const stored = findUserByEmail(email);
    if (!stored) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    setPassword(stored.id, newPassword);
    const user = { id: stored.id, name: stored.name, email: stored.email, createdAt: stored.createdAt };
    const token = signSession(user.id);
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Could not reset password." }, { status: 500 });
  }
}
