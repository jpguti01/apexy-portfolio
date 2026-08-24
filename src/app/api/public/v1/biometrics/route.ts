import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auditConnectRequest, authenticateConnectRequest } from "@/lib/connect/auth";
import { requestFingerprint } from "@/lib/connect/crypto";
import { ingestBiometric } from "@/lib/connect/ingest";

const BiometricSchema = z.object({
  external_id: z.string().max(200).optional().nullable(),
  metric: z.enum([
    "weight_kg",
    "body_fat_percent",
    "resting_hr_bpm",
    "hrv_ms",
    "steps",
    "glucose_mg_dl",
    "blood_pressure_systolic",
    "blood_pressure_diastolic",
    "recovery_score",
    "readiness_score",
    "custom",
  ]),
  value: z.number().finite(),
  unit: z.string().max(32).optional().nullable(),
  recorded_at: z.string().datetime(),
  source_name: z.string().max(120).optional().nullable(),
  raw_payload: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["read:biometrics"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 50), 200);
  const metric = req.nextUrl.searchParams.get("metric");

  let query = ctx.admin
    .from("connect_biometric_records")
    .select("id, external_id, metric, value, unit, recorded_at, source_name, created_at")
    .eq("patient_id", ctx.patientId)
    .order("recorded_at", { ascending: false })
    .limit(limit);
  if (metric) query = query.eq("metric", metric);

  const { data, error } = await query;
  if (error) {
    await auditConnectRequest({ ctx, method: "GET", path: "/api/public/v1/biometrics", scope: "read:biometrics", statusCode: 500, error: error.message });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }

  await auditConnectRequest({ ctx, method: "GET", path: "/api/public/v1/biometrics", scope: "read:biometrics", statusCode: 200 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["write:biometrics"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  const raw = await req.text();
  let payload: z.infer<typeof BiometricSchema>;
  try {
    payload = BiometricSchema.parse(JSON.parse(raw));
  } catch (error) {
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/biometrics", scope: "write:biometrics", statusCode: 400, requestHash: requestFingerprint([raw]), error: "invalid_payload" });
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const idempotencyKey = req.headers.get("idempotency-key") ?? payload.external_id ?? null;
  try {
    const record = await ingestBiometric(ctx, payload);
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/biometrics", scope: "write:biometrics", statusCode: 201, idempotencyKey, requestHash: requestFingerprint([raw]) });
    return NextResponse.json({ id: record.id, status: "accepted" }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "internal";
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/biometrics", scope: "write:biometrics", statusCode: 500, idempotencyKey, requestHash: requestFingerprint([raw]), error: message });
    return NextResponse.json({ error: "internal", detail: message }, { status: 500 });
  }
}
