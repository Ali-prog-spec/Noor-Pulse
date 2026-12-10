// @ts-nocheck
// Small in-memory rate limiter (per server process). Enough to stop brute force and AI-key abuse on a single instance.
import { NextResponse } from "next/server";

type Bucket = { n: number; reset: number };
const g = globalThis as unknown as { __rl?: Map<string, Bucket> };
const buckets = (g.__rl ??= new Map<string, Bucket>());

export function rateLimit(key: string, max: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.n += 1;
  return { ok: b.n <= max, retryAfter: Math.ceil((b.reset - now) / 1000) };
}

export function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

export const tooMany = (retryAfter: number) =>
  NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429, headers: { "Retry-After": String(retryAfter) } });

/** Guard for the AI-backed endpoints so the Groq key can't be burned by a script. Returns a 429 response or null. */
export function aiLimit(req: Request): NextResponse | null {
  const r = rateLimit(`ai:${clientIp(req)}`, 40, 60_000);
  return r.ok ? null : tooMany(r.retryAfter);
}
