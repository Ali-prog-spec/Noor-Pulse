// @ts-nocheck
import { normaliseText } from "@/lib/safety";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createGoogleUser, findUserByEmail, SESSION_COOKIE, signSession } from "@/lib/auth";
import { sendWelcomeEmail } from "@/lib/mail";
import { appOrigin, GOOGLE_STATE_COOKIE, googleConfigured, redirectUri } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = appOrigin(req);
  const fail = (code: string) => {
    const r = NextResponse.redirect(`${origin}/?auth_error=${code}`);
    r.cookies.set(GOOGLE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return r;
  };
  if (!googleConfigured()) return fail("google_not_configured");

  const q = new URL(req.url).searchParams;
  const code = q.get("code");
  const state = q.get("state");
  const saved = cookies().get(GOOGLE_STATE_COOKIE)?.value;
  if (q.get("error") || !code || !state || !saved || state !== saved) return fail("google_cancelled");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri(req),
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("google_failed");
    const { access_token } = await tokenRes.json();
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
    if (!infoRes.ok) return fail("google_failed");
    const info = await infoRes.json();
    if (!info?.email || info.email_verified !== true) return fail("google_unverified");

    const existing = await findUserByEmail(info.email);
    const user = existing
      ? { id: existing.id }
      : await createGoogleUser(normaliseText(String(info.name || info.email.split("@")[0])).replace(/[<>]/g, "").slice(0, 80), info.email);
    if (!existing) await sendWelcomeEmail(info.email, (user as { name?: string }).name || String(info.name || ""));

    const res = NextResponse.redirect(`${origin}/?auth=google`);
    res.cookies.set(SESSION_COOKIE, signSession(user.id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" });
    res.cookies.set(GOOGLE_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch {
    return fail("google_failed");
  }
}
