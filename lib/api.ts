import "server-only";
import { z } from "zod";
import { checkApiRequest } from "./auth";
import { ConflictError, NotFoundError } from "./mutations";
import { formatZodError } from "./validation";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function apiError(status: number, message: string) {
  return json({ error: message }, status);
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler with bearer-token auth and uniform error handling. */
export function api<C>(handler: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    if (!process.env.API_TOKEN) return apiError(503, "API_TOKEN is not configured on the server");
    const auth = await checkApiRequest(req.headers.get("authorization"));
    if (auth !== "ok") {
      const reasons = {
        missing: "Missing Authorization header",
        malformed: "Authorization header must be exactly 'Bearer <token>'",
        invalid: "Invalid API token",
      };
      return apiError(401, reasons[auth]);
    }
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof z.ZodError) return apiError(400, formatZodError(err));
      if (err instanceof NotFoundError) return apiError(404, err.message);
      if (err instanceof ConflictError) return apiError(409, err.message);
      if (err instanceof SyntaxError) return apiError(400, "Invalid JSON body");
      console.error(err);
      return apiError(500, "Internal error");
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  return req.json();
}

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new NotFoundError(`Invalid id: ${raw}`);
  return id;
}

/** Timezone used to interpret local times sent to the API (no browser cookie there). */
export function apiTimeZone(): string {
  const tz = process.env.APP_TIMEZONE;
  try {
    if (tz) {
      new Intl.DateTimeFormat("en-US", { timeZone: tz });
      return tz;
    }
  } catch {}
  return "UTC";
}

export function isBulk(body: unknown, key: string): boolean {
  return typeof body === "object" && body !== null && key in body;
}
