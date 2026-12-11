import { Router, type Request as ExpressRequest, type Response as ExpressResponse } from "express";
import {
  NextResponse,
  withRequestContext,
} from "../migrated/nextCompat";
import * as account from "../migrated/app/api/account/route";
import * as accountPassword from "../migrated/app/api/account/password/route";
import * as allergiesExtract from "../migrated/app/api/allergies/extract/route";
import * as authForgotPassword from "../migrated/app/api/auth/forgot-password/route";
import * as authGoogle from "../migrated/app/api/auth/google/route";
import * as authGoogleCallback from "../migrated/app/api/auth/google/callback/route";
import * as authLogin from "../migrated/app/api/auth/login/route";
import * as authLogout from "../migrated/app/api/auth/logout/route";
import * as authMe from "../migrated/app/api/auth/me/route";
import * as authProviders from "../migrated/app/api/auth/providers/route";
import * as authResetPassword from "../migrated/app/api/auth/reset-password/route";
import * as authSignup from "../migrated/app/api/auth/signup/route";
import * as conditionsExtract from "../migrated/app/api/conditions/extract/route";
import * as healthDoc from "../migrated/app/api/health/doc/route";
import * as mealParse from "../migrated/app/api/meal/parse/route";
import * as mealPhoto from "../migrated/app/api/meal/photo/route";
import * as planAdapt from "../migrated/app/api/plan/adapt/route";
import * as planAsk from "../migrated/app/api/plan/ask/route";
import * as planGenerate from "../migrated/app/api/plan/generate/route";
import * as profile from "../migrated/app/api/profile/route";
import * as state from "../migrated/app/api/state/route";
import * as summary from "../migrated/app/api/summary/route";
import * as usage from "../migrated/app/api/usage/route";

type Handler = (request: Request) => Promise<Response> | Response;
type RouteModule = Record<string, unknown>;

function handlers(module: RouteModule): Record<string, Handler> {
  return Object.fromEntries(
    Object.entries(module).filter(([key, value]) => key === key.toUpperCase() && typeof value === "function"),
  ) as Record<string, Handler>;
}

const routeHandlers: Record<string, Record<string, Handler>> = {
  "/account": handlers(account),
  "/account/password": handlers(accountPassword),
  "/allergies/extract": handlers(allergiesExtract),
  "/auth/forgot-password": handlers(authForgotPassword),
  "/auth/google": handlers(authGoogle),
  "/auth/google/callback": handlers(authGoogleCallback),
  "/auth/login": handlers(authLogin),
  "/auth/logout": handlers(authLogout),
  "/auth/me": handlers(authMe),
  "/auth/providers": handlers(authProviders),
  "/auth/reset-password": handlers(authResetPassword),
  "/auth/signup": handlers(authSignup),
  "/conditions/extract": handlers(conditionsExtract),
  "/health/doc": handlers(healthDoc),
  "/meal/parse": handlers(mealParse),
  "/meal/photo": handlers(mealPhoto),
  "/plan/adapt": handlers(planAdapt),
  "/plan/ask": handlers(planAsk),
  "/plan/generate": handlers(planGenerate),
  "/profile": handlers(profile),
  "/state": handlers(state),
  "/summary": handlers(summary),
  "/usage": handlers(usage),
};

const router = Router();

router.use(async (req: ExpressRequest, res: ExpressResponse, next) => {
  const path = req.path.replace(/\/+$/, "") || "/";
  const route = routeHandlers[path];
  if (!route) return next();

  const handler = route[req.method];
  if (!handler) {
    res.setHeader("Allow", Object.keys(route).join(", "));
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) headers.set(key, value.join(", "));
      else if (value !== undefined) headers.set(key, value);
    }
    const origin = `${req.protocol}://${req.get("host")}`;
    const body = req.body === undefined ? undefined : JSON.stringify(req.body);
    const request = new Request(new URL(req.originalUrl, origin), {
      method: req.method,
      headers,
      ...(body === undefined ? {} : { body }),
    });

    const response = await withRequestContext(req.get("cookie") ?? "", () => handler(request));
    res.status(response.status);
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "set-cookie") res.setHeader(key, value);
    });
    const cookieValues = (response as NextResponse).cookiesToSet;
    if (cookieValues?.length) res.setHeader("Set-Cookie", cookieValues);
    const payload = await response.arrayBuffer();
    res.end(Buffer.from(payload));
  } catch (error) {
    req.log?.error({ err: error }, "Migrated API route failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
