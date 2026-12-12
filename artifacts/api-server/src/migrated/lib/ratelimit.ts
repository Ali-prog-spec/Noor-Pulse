// @ts-nocheck
// Small in-memory rate limiter (per server process). Enough to stop brute force and AI-key abuse on a single instance.
import { NextResponse } from "next/server";
import { pool } from "@workspace/db";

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
  // On Vercel the platform sets these itself, so a caller can't fake them; elsewhere the first forwarded address is the best we have.
  return (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local").trim().slice(0, 64);
}

/** Same as rateLimit, but the counter lives in Postgres so it is shared by every serverless instance (falls back to memory without a database). */
export async function rateLimitShared(key: string, max: number, windowMs: number): Promise<{ ok: boolean; retryAfter: number }> {
  if (!process.env.DATABASE_URL) return rateLimit(key, max, windowMs);
  try {
    const now = Date.now();
    const r = await pool.query(
      `INSERT INTO rate_limits (key, n, reset_at) VALUES ($1, 1, $2)
       ON CONFLICT (key) DO UPDATE SET
         n = CASE WHEN rate_limits.reset_at < $3 THEN 1 ELSE rate_limits.n + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at < $3 THEN $2 ELSE rate_limits.reset_at END
       RETURNING n, reset_at`,
      [key.slice(0, 200), now + windowMs, now],
    );
    if (Math.random() < 0.02) pool.query("DELETE FROM rate_limits WHERE reset_at < $1", [now]).catch(() => {});
    const { n, reset_at } = r.rows[0];
    return { ok: Number(n) <= max, retryAfter: Math.max(1, Math.ceil((Number(reset_at) - now) / 1000)) };
  } catch {
    return rateLimit(key, max, windowMs); // never lock everyone out because the counter table is unavailable
  }
}

export const tooMany = (retryAfter: number) =>
  NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429, headers: { "Retry-After": String(retryAfter) } });

/** Guard for the AI-backed endpoints so the Groq key can't be burned by a script. Returns a 429 response or null. */
export function aiLimit(req: Request): NextResponse | null {
  const r = rateLimit(`ai:${clientIp(req)}`, 40, 60_000);
  return r.ok ? null : tooMany(r.retryAfter);
}
