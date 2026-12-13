// Repo policy checks that need no installs: every env var read in source is documented, shared logic stays single-sourced, no secrets in tracked files.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const walk = (d, out = []) => {
  for (const n of readdirSync(d)) {
    if (["node_modules", "dist", ".git", ".vercel", "video", "linkedin"].includes(n)) continue;
    const f = path.join(d, n);
    statSync(f).isDirectory() ? walk(f, out) : /\.(ts|tsx|mjs)$/.test(n) && out.push(f);
  }
  return out;
};
const files = walk(path.join(root, "artifacts")).concat(walk(path.join(root, "scripts")));

// 1. env vars documented
const example = readFileSync(path.join(root, ".env.example"), "utf8");
const used = new Set();
for (const f of files) for (const m of readFileSync(f, "utf8").matchAll(/process\.env\.([A-Z][A-Z0-9_]+)/g)) used.add(m[1]);
const ignore = new Set(["BASE_PATH", "REPL_ID", "VERCEL", "API_PROXY_TARGET", "NODE_ENV", "PORT"]);
for (const v of used) if (!ignore.has(v) && !new RegExp(`^#?\\s*${v}=`, "m").test(example)) errors.push(`.env.example is missing ${v}`);

// 2. shared logic must stay a re-export on the server
const shared = ["rules", "parse", "safety", "ask", "foods", "types", "ramadan", "prayer", "eid", "weekly", "verses", "i18n", "period"];
for (const n of shared) {
  const f = path.join(root, "artifacts/api-server/src/migrated/lib", n + ".ts");
  if (existsSync(f) && !readFileSync(f, "utf8").includes("noor-pulse/src/lib/" + n)) errors.push(`${path.relative(root, f)} must re-export the web copy, not duplicate it`);
}

// 3. no obvious secrets
const secret = /(gsk_[A-Za-z0-9]{20,}|re_[A-Za-z0-9]{20,}|postgres(ql)?:\/\/[^\s"'<>:]+:[^\s"'<>@]{6,}@)/;
for (const f of files) if (secret.test(readFileSync(f, "utf8"))) errors.push(`possible secret in ${path.relative(root, f)}`);

if (errors.length) { console.error(errors.map((e) => "lint: " + e).join("\n")); process.exit(1); }
console.log(`lint ok (${files.length} files, ${used.size} env vars checked)`);
