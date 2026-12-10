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
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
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

export function createResetToken(email: string): { code: string; resetToken: string } {
  const code = String(crypto.randomInt(100000, 1000000));
  const exp = Date.now() + 10 * 60 * 1000; // 10 minutes
  const norm = email.trim().toLowerCase();
  const payload = Buffer.from(JSON.stringify({ email: norm, code, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(`reset:${payload}`).digest("base64url");
  return { code, resetToken: `${payload}.${sig}` };
}

export function verifyResetToken(resetToken: string, email: string, code: string): boolean {
  const parts = resetToken.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(`reset:${payload}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data?.email || !data?.code || typeof data.exp !== "number" || data.exp < Date.now()) return false;
    const norm = email.trim().toLowerCase();
    return data.email === norm && String(data.code) === code.trim();
  } catch {
    return false;
  }
}
