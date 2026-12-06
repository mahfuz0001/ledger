import { NextResponse } from "next/server";
import { currentUser, sameOrigin } from "@/lib/auth";
import { database } from "@/lib/db";
import { applyMutation, type FinanceData, mutationSchema, normalizeData } from "@/lib/finance";
import { BodyError, readJsonBody } from "@/lib/request-body";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in to access your finances." }, { status: 401 });
    return NextResponse.json({ data: normalizeData(user.data as FinanceData), version: user.version }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return NextResponse.json({ error: "Could not load your finances. Please retry." }, { status: 503 }); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin not allowed." }, { status: 403 });
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Your session expired. Sign in again." }, { status: 401 });
    const value = await readJsonBody(request, 8192);
    if (!value || typeof value !== "object" || Array.isArray(value)) return NextResponse.json({ error: "Invalid data." }, { status: 400 });
    const body = value as Record<string, unknown>;
    const parsed = mutationSchema.safeParse(body.mutation);
    if (!parsed.success || !Number.isSafeInteger(body.version)) return NextResponse.json({ error: "Invalid data. Check your entries." }, { status: 400 });
    if (body.version !== user.version) return NextResponse.json({ error: "Your data changed in another tab. Refresh before saving." }, { status: 409 });
    let data: FinanceData;
    try { data = applyMutation(user.data as FinanceData, parsed.data); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid change." }, { status: 400 }); }
    const changed = await database()`UPDATE users SET data = ${JSON.stringify(data)}::jsonb, version = version + 1 WHERE id = ${user.id} AND version = ${body.version} RETURNING version`;
    if (!changed.length) return NextResponse.json({ error: "Another tab saved first. Refresh and retry." }, { status: 409 });
    return NextResponse.json({ data, version: changed[0].version });
  } catch (error) {
    if (error instanceof BodyError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not save. Your change was not applied. Please retry." }, { status: 503 });
  }
}
