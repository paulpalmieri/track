// Single-user auth.
// - Browser: APP_PASSWORD -> login form -> httpOnly cookie holding an HMAC derived from the password.
//   Changing APP_PASSWORD invalidates every session.
// - API (/api/v1): `Authorization: Bearer <API_TOKEN>`.

export const SESSION_COOKIE = "track_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

const encoder = new TextEncoder();

async function hmacHex(key: string, message: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string comparison (compares HMACs so lengths always match). */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const key = "track-compare";
  const [ha, hb] = await Promise.all([hmacHex(key, a), hmacHex(key, b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.APP_PASSWORD);
}

export async function expectedSessionToken(): Promise<string | null> {
  const password = process.env.APP_PASSWORD;
  if (!password) return null;
  return hmacHex(password, "track-session-v1");
}

export async function isValidSession(cookieValue: string | undefined | null): Promise<boolean> {
  const expected = await expectedSessionToken();
  if (!expected || !cookieValue) return false;
  return safeEqual(cookieValue, expected);
}

export async function checkPassword(input: string): Promise<boolean> {
  const password = process.env.APP_PASSWORD;
  if (!password) return false;
  return safeEqual(input, password);
}

export type ApiAuthResult = "ok" | "missing" | "malformed" | "invalid";

/** Checks `Authorization: Bearer <API_TOKEN>`. The failure reason never reveals anything about the token. */
export async function checkApiRequest(authorization: string | null): Promise<ApiAuthResult> {
  const token = process.env.API_TOKEN?.trim(); // tolerate whitespace pasted into the env var
  if (!authorization) return "missing";
  const m = authorization.match(/^Bearer\s+(\S+)\s*$/i);
  if (!m) return "malformed";
  return token && (await safeEqual(m[1], token)) ? "ok" : "invalid";
}
