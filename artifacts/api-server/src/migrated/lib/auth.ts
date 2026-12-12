import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import {
  db,
  usersTable,
  userStateTable,
  passwordResetsTable,
  type UserRow,
} from "@workspace/db";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "noor_session";
const DATA_DIR = path.join(process.cwd(), "data");
const SECRET_FILE = path.join(DATA_DIR, ".auth-secret");

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  createdAt: number;
  google?: boolean; // signed up with Google (no password)
};

export type StoredUser = PublicUser & {
  passwordHash: string;
};

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

let memorySecret: string | undefined;
function getSecret(): string {
  const configuredSecret = process.env.AUTH_SECRET ?? process.env.SESSION_SECRET;
  if (configuredSecret && configuredSecret.length >= 16) {
    return configuredSecret;
  }
  // No secret configured: derive a stable one from the database URL, so sessions survive restarts and
  // redeploys even where the filesystem is wiped (Replit autoscale). Set SESSION_SECRET to override.
  if (process.env.DATABASE_URL) {
    return crypto.createHmac("sha256", "noor-pulse-session-secret").update(process.env.DATABASE_URL).digest("hex");
  }
  try {
    ensureDir();
    if (fs.existsSync(SECRET_FILE)) {
      return fs.readFileSync(SECRET_FILE, "utf8").trim();
    }
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
    return generated;
  } catch {
    // Read-only filesystem (serverless) and no SESSION_SECRET: use a per-process key. Set SESSION_SECRET for stable sessions.
    return (memorySecret ??= crypto.randomBytes(32).toString("hex"));
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function signSession(userId: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(token: string): { uid: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data?.uid || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { uid: String(data.uid), exp: data.exp };
  } catch {
    return null;
  }
}

const toStored = (r: UserRow): StoredUser => ({
  id: r.id,
  name: r.name,
  email: r.email,
  passwordHash: r.passwordHash,
  createdAt: Number(r.createdAt),
});

const toPublic = (r: UserRow): PublicUser => ({
  id: r.id,
  name: r.name,
  email: r.email,
  createdAt: Number(r.createdAt),
  google: r.passwordHash.startsWith("google:"),
});

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const norm = email.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, norm))
    .limit(1);
  return row ? toStored(row) : undefined;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
  const [row] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);
  return row ? toPublic(row) : null;
}

export async function getStoredUserById(id: string): Promise<StoredUser | undefined> {
  const [row] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);
  return row ? toStored(row) : undefined;
}

export async function createUser(name: string, email: string, password: string): Promise<PublicUser> {
  const normEmail = email.trim().toLowerCase();
  if (await findUserByEmail(normEmail)) throw new Error("EMAIL_EXISTS");
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normEmail,
    passwordHash: hashPassword(password),
    createdAt: Date.now(),
  };
  try {
    await db.insert(usersTable).values({
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      createdAt: user.createdAt,
    });
  } catch (err: any) {
    if (err?.code === "23505" || err?.cause?.code === "23505") {
      throw new Error("EMAIL_EXISTS");
    }
    throw err;
  }
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

// Google accounts get an unusable password hash marker; they can never sign in with a password.
export async function createGoogleUser(name: string, email: string): Promise<PublicUser> {
  const user = {
    id: crypto.randomUUID(),
    name: name.trim().slice(0, 80) || "Friend",
    email: email.trim().toLowerCase(),
    createdAt: Date.now(),
  };
  await db.insert(usersTable).values({
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: "google:" + crypto.randomBytes(32).toString("hex"),
    createdAt: user.createdAt,
  });
  return { ...user, google: true };
}

export async function updateUserProfile(id: string, name: string, email: string): Promise<PublicUser> {
  const norm = email.trim().toLowerCase();
  const other = await findUserByEmail(norm);
  if (other && other.id !== id) throw new Error("EMAIL_EXISTS");
  await db
    .update(usersTable)
    .set({ name: name.trim(), email: norm })
    .where(eq(usersTable.id, id));
  const updated = await findUserById(id);
  if (!updated) throw new Error("USER_NOT_FOUND");
  return updated;
}

export async function setPassword(id: string, password: string): Promise<void> {
  await db
    .update(usersTable)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(usersTable.id, id));
}

export async function deleteUser(id: string): Promise<void> {
  await db.delete(usersTable).where(eq(usersTable.id, id)); // user_state cascades
}

export async function getUserState(id: string): Promise<{ state: unknown; updatedAt: number } | null> {
  const [row] = await db
    .select()
    .from(userStateTable)
    .where(eq(userStateTable.userId, id))
    .limit(1);
  if (!row) return null;
  try {
    return { state: JSON.parse(row.state), updatedAt: Number(row.updatedAt) };
  } catch {
    return null;
  }
}

export async function saveUserState(id: string, state: unknown): Promise<void> {
  const now = Date.now();
  const serialized = JSON.stringify(state);
  await db
    .insert(userStateTable)
    .values({ userId: id, state: serialized, updatedAt: now })
    .onConflictDoUpdate({
      target: userStateTable.userId,
      set: { state: serialized, updatedAt: now },
    });
}

export async function clearUserState(id: string): Promise<void> {
  await db.delete(userStateTable).where(eq(userStateTable.userId, id));
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = verifySession(token);
  if (!session) return null;
  return findUserById(session.uid);
}

const RESET_TTL_MS = 10 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
const hashCode = (email: string, code: string) =>
  crypto.createHmac("sha256", getSecret()).update(`reset:${email}:${code}`).digest("hex");

/** Creates a fresh 6-digit code for this email (replacing any earlier one). Only a keyed hash is stored. */
export async function createResetCode(email: string): Promise<string> {
  const norm = email.trim().toLowerCase();
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashCode(norm, code);
  const expiresAt = Date.now() + RESET_TTL_MS;
  await db
    .insert(passwordResetsTable)
    .values({ email: norm, codeHash, expiresAt, attempts: 0 })
    .onConflictDoUpdate({
      target: passwordResetsTable.email,
      set: { codeHash, expiresAt, attempts: 0 },
    });
  return code;
}

/** Single-use check: wrong guesses are counted (max 5) and the code is deleted on success, expiry or too many attempts. */
export async function consumeResetCode(email: string, code: string): Promise<boolean> {
  const norm = email.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(passwordResetsTable)
    .where(eq(passwordResetsTable.email, norm))
    .limit(1);
  if (!row) return false;
  if (Number(row.expiresAt) < Date.now() || row.attempts >= RESET_MAX_ATTEMPTS) {
    await db.delete(passwordResetsTable).where(eq(passwordResetsTable.email, norm));
    return false;
  }
  await db
    .update(passwordResetsTable)
    .set({ attempts: sql`${passwordResetsTable.attempts} + 1` })
    .where(eq(passwordResetsTable.email, norm));
  const a = Buffer.from(row.codeHash, "hex");
  const b = Buffer.from(hashCode(norm, String(code).trim()), "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  await db.delete(passwordResetsTable).where(eq(passwordResetsTable.email, norm));
  return true;
}

export const MIN_PASSWORD = 8;
