import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Json } from "@/types/database";
import { auditConnectRequest, authenticateConnectRequest } from "@/lib/connect/auth";
import { requestFingerprint } from "@/lib/connect/crypto";

const FinanceEventSchema = z.object({
  external_id: z.string().max(200).optional().nullable(),
  kind: z.enum(["payment", "subscription", "invoice", "payout", "refund", "commission", "other"]),
  direction: z.enum(["in", "out", "neutral"]),
  amount_cents: z.number().int().min(0).optional().nullable(),
  currency: z.string().trim().length(3).default("BRL"),
  status: z.string().max(80).optional().nullable(),
  occurred_at: z.string().datetime(),
  raw_payload: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await authenticateConnectRequest(req, ["write:finance"]);
  if (!auth.ok) return auth.response;
  const { ctx } = auth;

  const raw = await req.text();
  let payload: z.infer<typeof FinanceEventSchema>;
  try {
    payload = FinanceEventSchema.parse(JSON.parse(raw));
  } catch (error) {
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/finance/events", scope: "write:finance", statusCode: 400, requestHash: requestFingerprint([raw]), error: "invalid_payload" });
    return NextResponse.json({ error: "invalid_payload", detail: error instanceof Error ? error.message : undefined }, { status: 400 });
  }

  const idempotencyKey = req.headers.get("idempotency-key") ?? payload.external_id ?? null;
  const { data, error } = await ctx.admin
    .from("connect_finance_records")
    .upsert(
      {
        app_id: ctx.app.id,
        patient_id: ctx.patientId,
        external_id: payload.external_id ?? null,
        kind: payload.kind,
        direction: payload.direction,
        amount_cents: payload.amount_cents ?? null,
        currency: payload.currency.toUpperCase(),
        status: payload.status ?? null,
        occurred_at: payload.occurred_at,
        raw_payload: (payload.raw_payload ?? {}) as Json,
      },
      payload.external_id ? { onConflict: "app_id,external_id" } : undefined,
    )
    .select("id")
    .single();

  if (error) {
    await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/finance/events", scope: "write:finance", statusCode: 500, idempotencyKey, requestHash: requestFingerprint([raw]), error: error.message });
    return NextResponse.json({ error: "internal", detail: error.message }, { status: 500 });
  }

  await auditConnectRequest({ ctx, method: "POST", path: "/api/public/v1/finance/events", scope: "write:finance", statusCode: 201, idempotencyKey, requestHash: requestFingerprint([raw]) });
  return NextResponse.json({ id: data?.id, status: "accepted" }, { status: 201 });
}
