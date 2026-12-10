// @ts-nocheck
// SQLite storage (server-only). File lives in ./data (git-ignored). Override with DATABASE_PATH.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = process.env.DATABASE_PATH || path.join(DATA_DIR, "noorpulse.db");

const g = globalThis as unknown as { __noorDb?: Database.Database };

function open(): Database.Database {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const db = new Database(DB_FILE);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS user_state (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS password_resets (
      email TEXT PRIMARY KEY COLLATE NOCASE,
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    );
  `);
  migrateLegacyUsers(db);
  return db;
}

// One-time import of the earlier file-based accounts (data/users.json).
function migrateLegacyUsers(db: Database.Database) {
  const legacy = path.join(DATA_DIR, "users.json");
  if (!fs.existsSync(legacy)) return;
  try {
    const list = JSON.parse(fs.readFileSync(legacy, "utf8"));
    if (Array.isArray(list)) {
      const ins = db.prepare("INSERT OR IGNORE INTO users (id,name,email,password_hash,created_at) VALUES (?,?,?,?,?)");
      db.transaction(() => {
        for (const u of list) if (u?.id && u?.email && u?.passwordHash) ins.run(u.id, u.name ?? "", String(u.email).toLowerCase(), u.passwordHash, u.createdAt ?? Date.now());
      })();
    }
    fs.renameSync(legacy, legacy + ".migrated");
  } catch {}
}

export function db(): Database.Database {
  return (g.__noorDb ??= open());
}
