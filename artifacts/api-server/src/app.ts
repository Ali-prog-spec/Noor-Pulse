import express, { type Express } from "express";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// The app and its API share one origin, so no CORS headers are sent: other websites can't read the API from a browser.
app.disable("x-powered-by");
app.set("trust proxy", true);
app.use(express.json({ limit: "5mb" })); // photos are downsized in the browser first; Vercel itself caps a request at 4.5 MB

// Cross-site request guard: a browser that sends an Origin header with a change (POST/PUT/PATCH/DELETE) must send it from this site.
const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!UNSAFE.has(req.method) || !origin) return next();
  let originHost = "";
  try { originHost = new URL(origin).host; } catch { /* invalid Origin */ }
  const allowed = new Set<string>([String(req.headers["x-forwarded-host"] ?? "").split(",")[0].trim(), String(req.headers.host ?? "")]);
  if (process.env["APP_URL"]) { try { allowed.add(new URL(process.env["APP_URL"]).host); } catch { /* ignore */ } }
  if (originHost && allowed.has(originHost)) return next();
  // Local development only: the Vite dev server proxies from another localhost port.
  if (process.env["NODE_ENV"] !== "production" && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(originHost)) return next();
  res.status(403).json({ error: "Cross-site requests are not allowed." });
});
app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store"); // accounts, saved data and AI answers must never be cached by a browser or proxy
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), payment=()");
  next();
});

app.use("/api", router);

// Anything that isn't a real API route, and any error, gets a short JSON answer (never an HTML page or a stack trace).
app.use("/api", (_req, res) => { res.status(404).json({ error: "Not found" }); });
app.use((err: { status?: number; type?: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err?.type === "entity.too.large" ? 413 : err?.status && err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({ error: status === 413 ? "That is too large." : status === 400 ? "Invalid request." : status === 500 ? "Something went wrong." : "Request failed." });
});

export default app;
