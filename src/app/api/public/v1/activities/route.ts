import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auditConnectRequest, authenticateConnectRequest } from "@/lib/connect/auth";
import { requestFingerprint } from "@/lib/connect/crypto";
import { ingestActivity } from "@/lib/connect/ingest";

const ActivitySchema = z.object({
  external_id: z.string().max(200).optional().nullable(),
  kind: z.enum(["workout", "run", "ride", "walk", "swim", "strength", "mobility", "sport", "other"]).default("workout"),
  title: z.string().max(160).optional().nullable(),
  source_name: z.string().max(120).optional().nullable(),
  occurred_at: z.string().datetime(),
  started_at: z.string().datetime().optional().nullable(),
  completed_at: z.string().datetime().optional().nullable(),
  duration_seconds: z.number().int().min(0).max(7 * 24 * 3600).optional().nullable(),
  distance_meters: z.number().min(0).max(1_000_000).optional().nullable(),
  calories_kcal: z.number().min(0).max(100_000).optional().nullable(),
  steps: z.number().int().min(0).max(500_000).optional().nullable(),
  heart_rate_avg_bpm: z.number().int().min(20).max(240).optional().nullable(),
  heart_rate_max_bpm: z.number().int().min(20).max(260).optional().nullable(),
  elevation_gain_meters: z.number().min(-20_000).max(20_000).optional().nullable(),
  privacy: z.enum(["private", "specialist", "followers", "public"]).default("private"),
  raw_payload: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["read:activities"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;
  const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") ?? 30), 100);

  const { data, error } = await ctx.admin
    .from("connect_activity_records")
    .select("id, external_id, kind, title, source_name, occurred_at, started_at, completed_at, duration_seconds, distance_meters, calories_kcal, steps, heart_rate_avg_bpm, heart_rate_max_bpm, elevation_gain_meters, privacy, created_at")
    .eq("patient_id", ctx.patientId)
    .order("occurred_at", { ascending: false })
    .limit(limit);

  if (error) {
    await auditConnectRequest({ ctx, method: "GET", path: "/api/public/v1/activities", scope: "read:activities", statusCode: 500, error: error.message });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }

  await auditConnectRequest({ ctx, method: "GET", path: "/api/public/v1/activities", scope: "read:activities", statusCode: 200 });
  return NextResponse.json({ data: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["write:activities"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  const raw = await req.text();
  let payload: z.infer<typeof ActivitySchema>;
  try {
    payload = ActivitySchema.parse(JSON.parse(raw));
  } catch (error) {
    await auditConnectRequest({
      ctx,
      method: "POST",
      path: "/api/public/v1/activities",
      scope: "write:activities",
      statusCode: 400,
      requestHash: requestFingerprint([raw]),
      error: "invalid_payload",
    });
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const idempotencyKey = req.headers.get("idempotency-key") ?? payload.external_id ?? null;
  try {
    const record = await ingestActivity(ctx, payload);
    await auditConnectRequest({
      ctx,
      method: "POST",
      path: "/api/public/v1/activities",
      scope: "write:activities",
      statusCode: 201,
      idempotencyKey,
      requestHash: requestFingerprint([raw]),
    });
    return NextResponse.json({ id: record.id, status: "accepted" }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "internal";
    await auditConnectRequest({
      ctx,
      method: "POST",
      path: "/api/public/v1/activities",
      scope: "write:activities",
      statusCode: 500,
      idempotencyKey,
      requestHash: requestFingerprint([raw]),
      error: message,
    });
    return NextResponse.json({ error: "internal", detail: message }, { status: 500 });
  }
}
