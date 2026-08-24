import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auditConnectRequest, authenticateConnectRequest } from "@/lib/connect/auth";
import { requestFingerprint } from "@/lib/connect/crypto";
import { ingestSleep } from "@/lib/connect/ingest";

const SleepSchema = z.object({
  external_id: z.string().max(200).optional().nullable(),
  sleep_start: z.string().datetime(),
  sleep_end: z.string().datetime(),
  duration_seconds: z.number().int().min(0).max(7 * 24 * 3600).optional().nullable(),
  sleep_score: z.number().int().min(0).max(100).optional().nullable(),
  recovery_score: z.number().int().min(0).max(100).optional().nullable(),
  resting_hr_bpm: z.number().int().min(20).max(240).optional().nullable(),
  hrv_ms: z.number().min(0).max(1000).optional().nullable(),
  source_name: z.string().max(120).optional().nullable(),
  raw_payload: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["read:sleep"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 30), 100);

  const { data, error } = await ctx.admin
    .from("connect_sleep_records")
    .select("id, external_id, sleep_start, sleep_end, duration_seconds, sleep_score, recovery_score, resting_hr_bpm, hrv_ms, source_name, created_at")
    .eq("patient_id", ctx.patientId)
    .order("sleep_end", { ascending: false })
    .limit(limit);

  if (error) {
    await auditConnectRequest({ ctx, method: "GET", path: "/api/public/v1/sleep", scope: "read:sleep", statusCode: 500, error: error.message });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }

  await auditConnectRequest({ ctx, method: "GET", path: "/api/public/v1/sleep", scope: "read:sleep", statusCode: 200 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["write:sleep"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  const raw = await req.text();
  let payload: z.infer<typeof SleepSchema>;
  try {
    payload = SleepSchema.parse(JSON.parse(raw));
  } catch (error) {
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/sleep", scope: "write:sleep", statusCode: 400, requestHash: requestFingerprint([raw]), error: "invalid_payload" });
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const idempotencyKey = req.headers.get("idempotency-key") ?? payload.external_id ?? null;
  try {
    const record = await ingestSleep(ctx, payload);
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/sleep", scope: "write:sleep", statusCode: 201, idempotencyKey, requestHash: requestFingerprint([raw]) });
    return NextResponse.json({ id: record.id, status: "accepted" }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "internal";
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/sleep", scope: "write:sleep", statusCode: 500, idempotencyKey, requestHash: requestFingerprint([raw]), error: message });
    return NextResponse.json({ error: "internal", detail: message }, { status: 500 });
  }
}
