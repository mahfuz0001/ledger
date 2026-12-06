import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createSession, currentUser, hashPassword, rateLimit, sameOrigin, sessionCookie, tokenHash, verifyPassword } from "@/lib/auth";
import { database } from "@/lib/db";
import { emptyData } from "@/lib/finance";
import { BodyError, readJsonBody } from "@/lib/request-body";
export const runtime = "nodejs";
const schema = z.object({ mode: z.enum(["login", "register"]), email: z.email().max(254).transform(s => s.toLowerCase().trim()), password: z.string().min(10).max(128), name: z.string().trim().min(1).max(60).optional() });
export async function GET() {
  if (!process.env.DATABASE_URL) return NextResponse.json({ configured: false, user: null });
  try {
    const user = await currentUser();
    return NextResponse.json({ configured: true, user: user ? { email: user.email } : null });
  } catch { return NextResponse.json({ error: "Cannot connect to the database. Check your Neon configuration." }, { status: 503 }); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin not allowed. Check APP_URL." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Add your Neon DATABASE_URL to enable accounts." }, { status: 503 });
  try {
    const parsed = schema.safeParse(await readJsonBody(request, 4096));
    if (!parsed.success) return NextResponse.json({ error: "Enter a valid email and a password with 10 to 128 characters." }, { status: 400 });
    const { mode, email, password, name } = parsed.data;
    if (!(await rateLimit(email))) return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
    const sql = database();
    if (mode === "register") {
      const id = crypto.randomUUID();
      const hash = await hashPassword(password);
      const created = await sql`INSERT INTO users (id, email, password_hash, data) VALUES (${id}, ${email}, ${hash}, ${JSON.stringify(emptyData(name || "Friend"))}::jsonb) ON CONFLICT (email) DO NOTHING RETURNING id`;
      if (!created.length) return NextResponse.json({ error: "Could not create account. Try signing in instead." }, { status: 409 });
      await createSession(id);
    } else {
      const rows = await sql`SELECT id, password_hash FROM users WHERE email = ${email}`;
      // Derive even for unknown accounts to avoid a fast user-enumeration path.
      const fallback = "00000000000000000000000000000000:" + "00".repeat(64);
      const valid = await verifyPassword(password, rows[0]?.password_hash || fallback);
      if (!rows.length || !valid) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
      await createSession(rows[0].id);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof BodyError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Authentication failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Account service unavailable. Check database setup and try again." }, { status: 503 });
  }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin not allowed." }, { status: 403 });
  try {
    const jar = await cookies(); const token = jar.get(sessionCookie)?.value;
    if (token && process.env.DATABASE_URL) await database()`DELETE FROM sessions WHERE token_hash = ${tokenHash(token)}`;
    jar.delete(sessionCookie);
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not sign out. Try again." }, { status: 503 }); }
}
