// @ts-nocheck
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

/** Vision call (photo of a meal). The image is sent only for this request and never stored.
 *  Returns { data } on success, or { wait } (seconds) when Groq's per-minute token limit is hit. */
export async function groqVisionJSON(system: string, userText: string, dataUrl: string, timeoutMs = 25000, maxTokens = 450): Promise<{ data: unknown | null; wait?: number }> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { data: null };
  const once = async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b",
          temperature: 0.1,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: system },
            { role: "user", content: [{ type: "text", text: userText }, { type: "image_url", image_url: { url: dataUrl } }] },
          ],
        }),
        signal: ctrl.signal,
      });
      if (res.status === 429) {
        const ra = Number(res.headers.get("retry-after"));
        return { data: null, wait: Number.isFinite(ra) && ra > 0 ? Math.ceil(ra) : 20 };
      }
      if (!res.ok) return { data: null };
      const data = await res.json();
      const raw: string = data?.choices?.[0]?.message?.content ?? "";
      const m = raw.replace(/<think>[\s\S]*?<\/think>/g, "").match(/\{[\s\S]*\}/);
      return { data: m ? JSON.parse(m[0]) : null };
    } catch {
      return { data: null };
    } finally {
      clearTimeout(timer);
    }
  };
  let r = await once();
  if (r.wait && r.wait <= 25) { await new Promise((ok) => setTimeout(ok, r.wait! * 1000)); r = await once(); } // wait out the per-minute limit once (up to 25 s) instead of failing
  return r;
}
