// @ts-nocheck
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { db } from "./db";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "noor_session";
const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SECRET_FILE = path.join(DATA_DIR, ".auth-secret");

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  createdAt: number;
  google?: boolean; // signed up with Google (no password)
};

type StoredUser = PublicUser & {
  passwordHash: string;
};

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getSecret(): string {
  const configuredSecret = process.env.AUTH_SECRET ?? process.env.SESSION_SECRET;
  if (configuredSecret && configuredSecret.length >= 16) {
    return configuredSecret;
  }
  ensureDir();
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, "utf8").trim();
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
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

type Row = { id: string; name: string; email: string; password_hash: string; created_at: number };
const toStored = (r: Row): StoredUser => ({ id: r.id, name: r.name, email: r.email, passwordHash: r.password_hash, createdAt: r.created_at });
const toPublic = (r: Row): PublicUser => ({ id: r.id, name: r.name, email: r.email, createdAt: r.created_at, google: r.password_hash.startsWith("google:") });

export function findUserByEmail(email: string): StoredUser | undefined {
  const r = db().prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase()) as Row | undefined;
  return r ? toStored(r) : undefined;
}

export function findUserById(id: string): PublicUser | null {
  const r = db().prepare("SELECT * FROM users WHERE id = ?").get(id) as Row | undefined;
  return r ? toPublic(r) : null;
}

export function getStoredUserById(id: string): StoredUser | undefined {
  const r = db().prepare("SELECT * FROM users WHERE id = ?").get(id) as Row | undefined;
  return r ? toStored(r) : undefined;
}

export function createUser(name: string, email: string, password: string): PublicUser {
  const normEmail = email.trim().toLowerCase();
  if (findUserByEmail(normEmail)) throw new Error("EMAIL_EXISTS");
  const user: StoredUser = { id: crypto.randomUUID(), name: name.trim(), email: normEmail, passwordHash: hashPassword(password), createdAt: Date.now() };
  db().prepare("INSERT INTO users (id,name,email,password_hash,created_at) VALUES (?,?,?,?,?)").run(user.id, user.name, user.email, user.passwordHash, user.createdAt);
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

// Google accounts get an unusable password hash marker; they can never sign in with a password.
export function createGoogleUser(name: string, email: string): PublicUser {
  const user = { id: crypto.randomUUID(), name: name.trim().slice(0, 80) || "Friend", email: email.trim().toLowerCase(), createdAt: Date.now() };
  db().prepare("INSERT INTO users (id,name,email,password_hash,created_at) VALUES (?,?,?,?,?)").run(user.id, user.name, user.email, "google:" + crypto.randomBytes(32).toString("hex"), user.createdAt);
  return { ...user, google: true };
}

export function updateUserProfile(id: string, name: string, email: string): PublicUser {
  const norm = email.trim().toLowerCase();
  const other = findUserByEmail(norm);
  if (other && other.id !== id) throw new Error("EMAIL_EXISTS");
  db().prepare("UPDATE users SET name = ?, email = ? WHERE id = ?").run(name.trim(), norm, id);
  return findUserById(id)!;
}

export function setPassword(id: string, password: string) {
  db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), id);
}

export function deleteUser(id: string) {
  db().prepare("DELETE FROM users WHERE id = ?").run(id); // user_state cascades
}

export function getUserState(id: string): { state: unknown; updatedAt: number } | null {
  const r = db().prepare("SELECT state, updated_at FROM user_state WHERE user_id = ?").get(id) as { state: string; updated_at: number } | undefined;
  if (!r) return null;
  try { return { state: JSON.parse(r.state), updatedAt: r.updated_at }; } catch { return null; }
}

export function saveUserState(id: string, state: unknown) {
  db().prepare("INSERT INTO user_state (user_id,state,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET state=excluded.state, updated_at=excluded.updated_at").run(id, JSON.stringify(state), Date.now());
}

export function clearUserState(id: string) {
  db().prepare("DELETE FROM user_state WHERE user_id = ?").run(id);
}

export function getSessionUser(): PublicUser | null {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = verifySession(token);
  if (!session) return null;
  return findUserById(session.uid);
}

const RESET_TTL_MS = 10 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
const hashCode = (email: string, code: string) => crypto.createHmac("sha256", getSecret()).update(`reset:${email}:${code}`).digest("hex");

/** Creates a fresh 6-digit code for this email (replacing any earlier one). Only a keyed hash is stored. */
export function createResetCode(email: string): string {
  const norm = email.trim().toLowerCase();
  const code = String(crypto.randomInt(100000, 1000000));
  db().prepare("INSERT INTO password_resets (email, code_hash, expires_at, attempts) VALUES (?,?,?,0) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0")
    .run(norm, hashCode(norm, code), Date.now() + RESET_TTL_MS);
  return code;
}

/** Single-use check: wrong guesses are counted (max 5) and the code is deleted on success, expiry or too many attempts. */
export function consumeResetCode(email: string, code: string): boolean {
  const norm = email.trim().toLowerCase();
  const row = db().prepare("SELECT code_hash, expires_at, attempts FROM password_resets WHERE email = ?").get(norm) as { code_hash: string; expires_at: number; attempts: number } | undefined;
  if (!row) return false;
  if (row.expires_at < Date.now() || row.attempts >= RESET_MAX_ATTEMPTS) {
    db().prepare("DELETE FROM password_resets WHERE email = ?").run(norm);
    return false;
  }
  db().prepare("UPDATE password_resets SET attempts = attempts + 1 WHERE email = ?").run(norm);
  const a = Buffer.from(row.code_hash, "hex");
  const b = Buffer.from(hashCode(norm, String(code).trim()), "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  db().prepare("DELETE FROM password_resets WHERE email = ?").run(norm);
  return true;
}

export const MIN_PASSWORD = 8;
