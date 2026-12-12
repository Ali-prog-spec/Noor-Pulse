// @ts-nocheck
import { normaliseText } from "@/lib/safety";
import { NextResponse } from "next/server";
import { rateLimit, tooMany } from "@/lib/ratelimit";
import { deleteUser, getSessionUser, getStoredUserById, SESSION_COOKIE, updateUserProfile, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Update name / email
export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const name = typeof b?.name === "string" ? normaliseText(String(b.name)).replace(/[<>]/g, "").slice(0, 80) : "";
  const email = typeof b?.email === "string" ? b.email.trim().slice(0, 254) : "";
  if (name.length < 2) return NextResponse.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  try { return NextResponse.json({ user: await updateUserProfile(user.id, name, email) }); }
  catch (e: any) { return NextResponse.json({ error: e?.message === "EMAIL_EXISTS" ? "That email is already in use." : "Could not update account." }, { status: e?.message === "EMAIL_EXISTS" ? 409 : 500 }); }
}

// Permanently delete the account and all stored data (requires password)
export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const lim = rateLimit(`del:${user.id}`, 5, 15 * 60_000);
  if (!lim.ok) return tooMany(lim.retryAfter);
  const b = await req.json().catch(() => ({}));
  const stored = await getStoredUserById(user.id);
  const isGoogle = stored?.passwordHash.startsWith("google:");
  const ok = isGoogle
    ? typeof b?.confirmEmail === "string" && b.confirmEmail.trim().toLowerCase() === stored!.email
    : !!stored && typeof b?.password === "string" && verifyPassword(b.password, stored.passwordHash);
  if (!ok) return NextResponse.json({ error: isGoogle ? "Email doesn't match." : "Password is incorrect." }, { status: 403 });
  await deleteUser(user.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
