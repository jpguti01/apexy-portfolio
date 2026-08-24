import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Json } from "@/types/database";
import { auditConnectRequest, authenticateConnectRequest } from "@/lib/connect/auth";
import { requestFingerprint } from "@/lib/connect/crypto";

const ManagementEventSchema = z.object({
  external_id: z.string().max(200).optional().nullable(),
  entity_type: z.enum(["patient", "appointment", "task", "lead", "team", "inventory", "document", "other"]),
  action: z.string().trim().min(2).max(80),
  title: z.string().trim().max(180).optional().nullable(),
  occurred_at: z.string().datetime().optional(),
  raw_payload: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["write:management"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  const raw = await req.text();
  let payload: z.infer<typeof ManagementEventSchema>;
  try {
    payload = ManagementEventSchema.parse(JSON.parse(raw));
  } catch (error) {
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/management/events", scope: "write:management", statusCode: 400, requestHash: requestFingerprint([raw]), error: "invalid_payload" });
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const idempotencyKey = req.headers.get("idempotency-key") ?? payload.external_id ?? null;
  const { data, error } = await ctx.admin
    .from("connect_management_events")
    .upsert(
      {
        app_id: ctx.app.id,
        patient_id: ctx.patientId,
        external_id: payload.external_id ?? null,
        entity_type: payload.entity_type,
        action: payload.action,
        title: payload.title ?? null,
        occurred_at: payload.occurred_at ?? new Date().toISOString(),
        raw_payload: (payload.raw_payload ?? {}) as Json,
      },
      payload.external_id ? { onConflict: "app_id,external_id" } : undefined,
    )
    .select("id")
    .single();

  if (error) {
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/management/events", scope: "write:management", statusCode: 500, idempotencyKey, requestHash: requestFingerprint([raw]), error: error.message });
    return NextResponse.json({ error: "internal", detail: error.message }, { status: 500 });
  }

  await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/management/events", scope: "write:management", statusCode: 201, idempotencyKey, requestHash: requestFingerprint([raw]) });
  return NextResponse.json({ id: data?.id, status: "accepted" }, { status: 201 });
}
