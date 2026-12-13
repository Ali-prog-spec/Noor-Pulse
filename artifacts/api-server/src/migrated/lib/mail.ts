// @ts-nocheck
// Sends mail through Resend's HTTP API (no extra dependency). Configure RESEND_API_KEY and MAIL_FROM.
// In development with no key, the message is printed to the SERVER console only (never returned to the browser).
export type ResetMode = "email" | "console" | "off";

export function resetMode(): ResetMode {
  if (process.env.RESEND_API_KEY) return "email";
  return process.env.NODE_ENV === "development" ? "console" : "off";
}

export async function sendResetCode(to: string, code: string): Promise<boolean> {
  const mode = resetMode();
  if (mode === "console") {
    console.log(`[dev only] Password reset code for ${to}: ${code}`);
    return true;
  }
  if (mode === "off") return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || "Noor Pulse <onboarding@resend.dev>",
        to: [to],
        subject: "Your Noor Pulse password reset code",
        text: `Your Noor Pulse password reset code is ${code}.\n\nIt expires in 10 minutes. If you didn't ask for this, you can ignore this email; your password has not been changed.`,
      }),
    });
    if (!res.ok) console.error(`[mail] Resend rejected the reset email: ${res.status} ${(await res.text().catch(() => "")).slice(0, 300)}`);
    return res.ok;
  } catch (e) {
    console.error("[mail] Could not reach Resend:", (e as Error)?.message);
    return false;
  }
}

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A warm welcome after sign-up (email or Google). Best effort: never throws and never blocks or fails sign-up. */
export async function sendWelcomeEmail(to: string, name: string): Promise<boolean> {
  const first = (name || "").trim().split(/\s+/)[0] || "there";
  const origin = (process.env.APP_URL || "https://noor-pulse.vercel.app").replace(/\/+$/, "");
  const mode = resetMode();
  if (mode === "console") { console.log(`[dev only] Welcome email to ${to}`); return true; }
  if (mode === "off") return false;
  const points = [
    ["A plan made for you", "Sehri and Iftar meals for all 30 days, shaped by your body, your goals, your health conditions and allergies."],
    ["Ask Noor", "Tell it what you feel like eating, by typing or by speaking in English or Urdu, and it adjusts your plan, with a clear reason whenever a food doesn't suit you."],
    ["Gentle daily check-ins", "Log your energy, water and meals, and your next days adapt to how you are really doing."],
    ["Grocery list and reminders", "A shopping list for the week, plus water, Sehri and Iftar reminders for your city."],
    ["Reports you can share", "A 30-day plan and a clinician summary as PDFs, ready to show your doctor."],
  ];
  const text = `Assalamu alaikum ${first},\n\nWelcome to Noor Pulse, and thank you for joining us. Ramadan Mubarak!\n\nHere is what you can do:\n${points.map(([h, d]) => `- ${h}: ${d}`).join("\n")}\n\nGet started: ${origin}\n\nNoor Pulse gives general wellness guidance, not medical advice. Please talk to your doctor about fasting if you have a health condition.\n\nWith warm wishes,\nThe Noor Pulse team`;
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:auto;color:#1f2937;line-height:1.55">
<div style="background:#0f766e;color:#fff;padding:22px 24px;border-radius:14px 14px 0 0"><div style="font-size:22px;font-weight:700">Noor Pulse</div><div style="opacity:.9">Ramadan energy, nutrition and health companion</div></div>
<div style="border:1px solid #e5e7eb;border-top:0;padding:24px;border-radius:0 0 14px 14px">
<p style="font-size:18px;margin:0 0 8px"><b>Assalamu alaikum ${escHtml(first)},</b></p>
<p>Welcome to Noor Pulse, and thank you for joining us. Ramadan Mubarak! We are so glad you are here.</p>
<p style="margin-bottom:6px"><b>Here is what you can do:</b></p>
<ul style="padding-left:20px;margin-top:0">${points.map(([h, d]) => `<li style="margin-bottom:8px"><b>${h}.</b> ${d}</li>`).join("")}</ul>
<p style="text-align:center;margin:24px 0"><a href="${origin}" style="background:#0f766e;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600">Open Noor Pulse</a></p>
<p style="font-size:13px;color:#6b7280">Noor Pulse gives general wellness guidance, not medical advice. Please talk to your doctor about fasting if you have a health condition.</p>
<p style="margin-bottom:0">With warm wishes,<br><b>The Noor Pulse team</b></p></div></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: process.env.MAIL_FROM || "Noor Pulse <onboarding@resend.dev>", to: [to], subject: "Welcome to Noor Pulse 🌙", text, html }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`[mail] Resend rejected the welcome email: ${res.status} ${(await res.text().catch(() => "")).slice(0, 300)}`);
    return res.ok;
  } catch (e) {
    console.error("[mail] Could not send the welcome email:", (e as Error)?.message);
    return false;
  }
}
