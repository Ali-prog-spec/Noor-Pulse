import { AsyncLocalStorage } from "node:async_hooks";

type CookieOptions = {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "strict" | "lax" | "none";
  path?: string;
  maxAge?: number;
};

type RequestContext = { cookieHeader: string };

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function withRequestContext<T>(cookieHeader: string, callback: () => T): T {
  return requestContext.run({ cookieHeader }, callback);
}

export function cookies() {
  const header = requestContext.getStore()?.cookieHeader ?? "";
  const values = new Map<string, string>();
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (!name) continue;
    try {
      values.set(name, decodeURIComponent(value));
    } catch {
      values.set(name, value);
    }
  }
  return {
    get(name: string) {
      const value = values.get(name);
      return value === undefined ? undefined : { name, value };
    },
  };
}

export class NextResponse extends Response {
  readonly cookiesToSet: string[] = [];

  private constructor(body?: string | null, init?: ResponseInit) {
    super(body, init);
  }

  static json(body: unknown, init: ResponseInit = {}) {
    const headers = new Headers(init.headers);
    if (!headers.has("content-type")) headers.set("content-type", "application/json; charset=utf-8");
    return new NextResponse(JSON.stringify(body), { ...init, headers });
  }

  static redirect(url: string | URL, status = 302) {
    return new NextResponse(null, { status, headers: { location: String(url) } });
  }

  readonly cookies = {
    set: (name: string, value: string, options: CookieOptions = {}) => {
      const parts = [`${name}=${encodeURIComponent(value)}`];
      if (options.path) parts.push(`Path=${options.path}`);
      if (options.maxAge !== undefined) parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
      if (options.httpOnly) parts.push("HttpOnly");
      if (options.secure) parts.push("Secure");
      if (options.sameSite) parts.push(`SameSite=${options.sameSite[0].toUpperCase()}${options.sameSite.slice(1)}`);
      this.cookiesToSet.push(parts.join("; "));
    },
  };
}
