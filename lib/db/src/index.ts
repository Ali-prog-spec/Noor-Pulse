import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

// Don't crash the whole API when the database isn't configured: guest mode and the AI routes
// don't need it. Anything that does need it fails with a normal (caught) connection error.
if (!process.env.DATABASE_URL) {
  console.warn("[db] DATABASE_URL is not set: accounts and sync are unavailable (guest mode and AI features still work).");
}

// Hosted Postgres (Neon, Supabase, ...) needs TLS; local Postgres usually doesn't. The URL's own ?sslmode wins.
const url = process.env.DATABASE_URL ?? "";
const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
const needsTls = !!url && !isLocal && !/sslmode=/.test(url);
// Serverless: every warm instance holds its own pool, so keep it tiny (use the provider's pooled connection string).
const serverless = !!process.env.VERCEL;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ...(needsTls ? { ssl: { rejectUnauthorized: false } } : {}),
  max: serverless ? 2 : 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 8_000,
});
// A dropped idle connection (Postgres restart, serverless idle timeout) must not crash Node.
pool.on("error", (err) => console.error("[db] idle client error:", err.message));
export const db = drizzle(pool, { schema });

/** Idempotent: creates the tables if they don't exist yet, so a fresh Postgres works without a manual `db push`. */
export async function ensureSchema(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id text PRIMARY KEY,
      name text NOT NULL,
      email text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      created_at bigint NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_state (
      user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state text NOT NULL,
      updated_at bigint NOT NULL
    );
    CREATE TABLE IF NOT EXISTS password_resets (
      email text PRIMARY KEY,
      code_hash text NOT NULL,
      expires_at bigint NOT NULL,
      attempts integer NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
      key text PRIMARY KEY,
      n integer NOT NULL,
      reset_at bigint NOT NULL
    );
  `);
}

export * from "./schema";
