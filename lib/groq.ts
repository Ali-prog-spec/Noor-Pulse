// Server-side only. The key lives in the GROQ_API_KEY environment variable (Replit Secrets / .env).
export async function groqJSON(system: string, user: string, timeoutMs = 12000): Promise<unknown | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        temperature: 0.1,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return JSON.parse(data?.choices?.[0]?.message?.content ?? "null");
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const NOT_A_DOCTOR =
  "You are a nutrition assistant for Pakistani Ramadan meal logging; you are not a doctor. Never give diagnosis, medication or dose advice, fasting-eligibility decisions, or personalized medical thresholds. Do not invent nutrition facts.";
