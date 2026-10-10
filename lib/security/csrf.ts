import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const CSRF_SECRET = process.env.ENCRYPTION_KEY || "vanniejay-csrf-secret";
const SEPARATOR = ".";

export function createCsrfToken(sessionId: string): string {
  const token = randomBytes(32).toString("base64url");
  const signature = sign(token, sessionId);
  return `${token}${SEPARATOR}${signature}`;
}

export function verifyCsrfToken(token: string, sessionId: string): boolean {
  if (!token || !token.includes(SEPARATOR)) return false;
  const [rawToken, signature] = token.split(SEPARATOR);
  if (!rawToken || !signature) return false;
  const expected = sign(rawToken, sessionId);
  const actual = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actual.length !== expectedBuffer.length) return false;
  return timingSafeEqual(actual, expectedBuffer);
}

function sign(token: string, sessionId: string): string {
  return createHmac("sha256", CSRF_SECRET).update(`${sessionId}:${token}`).digest("base64url");
}
