// Zero-dependency test runner: bundles tests/*.test.ts with esbuild (already a dependency of the api-server) and runs them with node --test.
import { createRequire } from "node:module";
import { readdirSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "artifacts/api-server/package.json"));
const esbuild = require("esbuild");
const out = path.join(root, "node_modules/.cache/tests");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const dir = path.join(root, "tests");
const entries = readdirSync(dir).filter((f) => f.endsWith(".test.ts")).map((f) => path.join(dir, f));
await esbuild.build({ entryPoints: entries, outdir: out, bundle: true, platform: "node", format: "esm", outExtension: { ".js": ".mjs" }, logLevel: "warning" });

const files = entries.map((f) => path.join(out, path.basename(f).replace(/\.ts$/, ".mjs")));
const r = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
process.exit(r.status ?? 1);
