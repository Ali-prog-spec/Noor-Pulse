// @ts-nocheck
import { NextResponse } from "next/server";
import { createResetCode, findUserByEmail } from "@/lib/auth";
import { resetMode, sendResetCode } from "@/lib/mail";
import { clientIp, rateLimitShared, tooMany } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

// Always answers the same way whether or not the account exists (no account enumeration), and never returns the code.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254) return NextResponse.json({ error: "Please enter your email address." }, { status: 400 });
    if (resetMode() === "off") return NextResponse.json({ error: "Password reset by email isn't set up on this server." }, { status: 503 });

    const ip = await rateLimitShared(`forgot-ip:${clientIp(req)}`, 5, 15 * 60_000);
    const em = await rateLimitShared(`forgot-email:${email}`, 3, 15 * 60_000);
    if (!ip.ok || !em.ok) return tooMany(Math.max(ip.retryAfter, em.retryAfter));

    const user = await findUserByEmail(email);
    // Google-only accounts have no password to reset; send nothing but answer identically.
    if (user && !user.passwordHash.startsWith("google:")) await sendResetCode(email, await createResetCode(email));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not start password reset." }, { status: 500 });
  }
}
