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
