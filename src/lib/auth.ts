import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { database } from "./db";
const derive = promisify(scrypt);
export const sessionCookie = "ledger_session";
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, 64) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(":");
  const expected = Buffer.from(hex, "hex");
  const actual = await derive(password, salt, 64) as Buffer;
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export function tokenHash(token: string) { return createHash("sha256").update(token).digest("hex"); }
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 180 * 86400000);
  await database()`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (${tokenHash(token)}, ${userId}, ${expires.toISOString()})`;
  (await cookies()).set(sessionCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires });
}
export async function currentUser() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !process.env.DATABASE_URL) return null;
  const rows = await database()`SELECT u.id, u.email, u.data, u.version FROM users u JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = ${tokenHash(token)} AND s.expires_at > now()`;
  return rows[0] ?? null;
}
export function sameOrigin(request: Request) {
  const expected = process.env.APP_URL || (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  return !!expected && request.headers.get("origin") === new URL(expected).origin;
}
export async function rateLimit(key: string) {
  const hashed = tokenHash(key);
  const rows = await database()`INSERT INTO auth_attempts (key) VALUES (${hashed}) ON CONFLICT (key) DO UPDATE SET attempts = CASE WHEN auth_attempts.window_start < now() - interval '15 minutes' THEN 1 ELSE auth_attempts.attempts + 1 END, window_start = CASE WHEN auth_attempts.window_start < now() - interval '15 minutes' THEN now() ELSE auth_attempts.window_start END RETURNING attempts`;
  return rows[0].attempts <= 15;
}
