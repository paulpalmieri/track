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

export async function isValidApiRequest(authorization: string | null): Promise<boolean> {
  const token = process.env.API_TOKEN;
  if (!token || !authorization) return false;
  const m = authorization.match(/^Bearer\s+(.+)$/i);
  if (!m) return false;
  return safeEqual(m[1].trim(), token);
}
