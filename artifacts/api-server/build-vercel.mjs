// Builds the whole site for Vercel using the Build Output API (v3):
//   .vercel/output/static            the Vite front end
//   .vercel/output/functions/api.func  the Express API, bundled into one file
//   .vercel/output/config.json       /api/* -> the function, everything else -> the SPA
// Run from the repo root after the front end has been built: pnpm run build:vercel
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cp, mkdir, rm, writeFile, access } from "node:fs/promises";
import { build as esbuild } from "esbuild";

const apiDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(apiDir, "../..");
const out = path.resolve(root, ".vercel/output");
const webDist = path.resolve(root, "artifacts/noor-pulse/dist/public");
const fn = path.resolve(out, "functions/api.func");
const migratedRoot = path.resolve(apiDir, "src/migrated");

try { await access(path.join(webDist, "index.html")); } catch {
  console.error(`Front end not built: ${webDist}/index.html is missing. Run the noor-pulse build first.`);
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(fn, { recursive: true });
await cp(webDist, path.resolve(out, "static"), { recursive: true });

await esbuild({
  entryPoints: [path.resolve(apiDir, "src/vercel.ts")],
  outfile: path.resolve(fn, "index.mjs"),
  platform: "node",
  target: "node22",
  bundle: true,
  format: "esm",
  minify: false,
  sourcemap: false,
  logLevel: "info",
  external: ["pg-native"],
  plugins: [{
    name: "migrated-next-route-aliases",
    setup(b) {
      b.onResolve({ filter: /^@\// }, (a) => ({ path: `${path.resolve(migratedRoot, a.path.slice(2))}.ts` }));
      b.onResolve({ filter: /^next\/(server|headers)$/ }, () => ({ path: path.resolve(migratedRoot, "nextCompat.ts") }));
    },
  }],
  // CommonJS packages (express, pg, pino) inside an ES module bundle.
  banner: {
    js: `import { createRequire as __cr } from 'node:module';
import __p from 'node:path';
import __u from 'node:url';
const require = __cr(import.meta.url);
const __filename = __u.fileURLToPath(import.meta.url);
const __dirname = __p.dirname(__filename);`,
  },
});

await writeFile(path.resolve(fn, "package.json"), JSON.stringify({ type: "module" }));
await writeFile(path.resolve(fn, ".vc-config.json"), JSON.stringify({
  runtime: "nodejs22.x",
  handler: "index.mjs",
  launcherType: "Nodejs",
  shouldAddHelpers: false, // Express reads the raw request body itself
  maxDuration: 60,
}, null, 2));
await writeFile(path.resolve(out, "config.json"), JSON.stringify({
  version: 3,
  routes: [
    {
      src: "/(.*)",
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "Permissions-Policy": "camera=(self), microphone=(self), geolocation=(self), payment=()",
        "Content-Security-Policy": [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data: blob: https:",
          "media-src 'self' blob: data:",
          "connect-src 'self' https://api.aladhan.com https://*.aladhan.com",
          "worker-src 'self' blob:",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self' https://accounts.google.com",
        ].join("; "),
      },
      continue: true,
    },
    { src: "/api/(.*)", dest: "/api" },
    { src: "/api", dest: "/api" },
    { handle: "filesystem" },
    { src: "/(.*)", dest: "/index.html" },
  ],
}, null, 2));
console.log("Vercel output ready in", out);
