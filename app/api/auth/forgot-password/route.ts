import { NextResponse } from "next/server";
import { createResetToken, findUserByEmail } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email) {
      return NextResponse.json({ error: "Please enter your email address." }, { status: 400 });
    }

    const user = findUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: "No account found with that email." }, { status: 404 });
    }

    const { code, resetToken } = createResetToken(email);
    return NextResponse.json({ ok: true, resetToken, demoCode: code });
  } catch {
    return NextResponse.json({ error: "Could not start password reset." }, { status: 500 });
  }
}
