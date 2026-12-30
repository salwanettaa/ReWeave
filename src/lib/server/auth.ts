import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { DEMO_ACCOUNT_PASSWORD, demoAccountProfiles, type DemoAccountId, type DemoAccountProfile } from "@/lib/demo-accounts";

export const SESSION_COOKIE = "reweave_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_SALT = randomBytes(16);
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

function sessionSecret() {
  return process.env.AUTH_SECRET || process.env.SESSION_SECRET || "reweave-synthetic-demo-session-secret-2026";
}

function hashPassword(secret: string) {
  return scryptSync(secret, PASSWORD_SALT, 64, SCRYPT_PARAMS);
}

function constantTimeBuffersEqual(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

function signPayload(payloadB64: string) {
  return createHmac("sha256", sessionSecret()).update(payloadB64).digest("base64url");
}

export function createSessionToken(accountId: DemoAccountId, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ id: accountId, exp: now + SESSION_TTL_MS }), "utf8").toString("base64url");
  return `${payload}.${signPayload(payload)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): DemoAccountId | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  if (!constantTimeBuffersEqual(Buffer.from(sig, "utf8"), Buffer.from(expectedSig, "utf8"))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as { id?: unknown; exp?: unknown };
    if (typeof parsed.id !== "string" || typeof parsed.exp !== "number" || parsed.exp <= now) return null;
    const found = demoAccountProfiles.find((item) => item.id === parsed.id);
    return found ? found.id : null;
  } catch {
    return null;
  }
}

export function verifyDemoCredentials(identifier: string, password: string): DemoAccountProfile | null {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized || !password) return null;

  const account = demoAccountProfiles.find(
    (item) =>
      item.email.toLowerCase() === normalized ||
      item.demoId.toLowerCase() === normalized ||
      item.id.toLowerCase() === normalized ||
      (item.aliases ?? []).some((alias) => alias.toLowerCase() === normalized)
  );
  if (!account) return null;

  const expectedPassword = process.env.DEMO_ACCOUNT_PASSWORD || DEMO_ACCOUNT_PASSWORD;
  if (!constantTimeBuffersEqual(hashPassword(password), hashPassword(expectedPassword))) return null;
  return account;
}

export function sessionCookieOptions(maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
