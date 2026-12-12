import type { IncomingMessage, ServerResponse } from "node:http";
import { ensureSchema } from "@workspace/db";
import app from "./app";
import { logger } from "./lib/logger";

// Vercel entry point: the same Express app, run per request instead of listening on a port.
// The tables are created once per warm instance, before the first request is answered.
let ready: Promise<void> | undefined;
function prepare(): Promise<void> {
  if (!process.env["DATABASE_URL"]) return Promise.resolve();
  return (ready ??= ensureSchema().catch((err) => {
    ready = undefined; // try again on the next request
    logger.error({ err }, "Could not prepare the database tables");
  }));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // The app is mounted at /api; make sure that prefix is present even if the platform handed us a rewritten path.
  if (req.url && !req.url.startsWith("/api")) req.url = "/api" + (req.url.startsWith("/") ? "" : "/") + req.url;
  await prepare();
  (app as unknown as (req: IncomingMessage, res: ServerResponse) => void)(req, res);
}
