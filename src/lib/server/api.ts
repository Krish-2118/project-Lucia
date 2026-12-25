import "server-only";
import { tooMany } from "./rate-limit";
import { huntReady } from "./supabase";

const MAX_BODY = 4096;

/** Replies are per visitor, so nothing may cache them. */
export const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

// CSRF: only our own pages may post. Browsers set these headers themselves; a page cannot fake them. (The cookies are SameSite too.)
function fromOurPages(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  try { return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host"); } catch { return false; }
}

/**
 * Wraps a POST handler: same-origin JSON only, small bodies only, and errors are logged here but never described to the visitor.
 * Throw nothing on purpose from a handler; return reply(...) instead.
 */
export function post<Context = unknown>(handler: (body: Record<string, unknown>, context: Context, request: Request) => Promise<Response>) {
  return async (request: Request, context: Context) => {
    if (tooMany(request)) return reply({ error: "busy" }, 429);
    if (!fromOurPages(request)) return reply({ error: "forbidden" }, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "bad-request" }, 415);
    if (!huntReady) return reply({ error: "off" }, 503);
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return reply({ error: "bad-request" }, 413);
    let body: unknown;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY) return reply({ error: "bad-request" }, 413);
      body = JSON.parse(text);
    } catch { return reply({ error: "bad-request" }, 400); }
    if (typeof body !== "object" || body === null || Array.isArray(body)) return reply({ error: "bad-request" }, 400);
    try { return await handler(body as Record<string, unknown>, context, request); }
    catch (error) {
      console.error("[hunt]", new URL(request.url).pathname, error instanceof Error ? error.message : error);
      return reply({ error: "server" }, 500);
    }
  };
}
