import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  asJunctionClient,
  type WebhookEventInsert,
  type WebhookEventUpdate,
} from "@/lib/junction/database-extensions";
import { processJunctionEvent } from "@/lib/junction/handler";
import {
  JunctionSignatureError,
  verifyJunctionSignature,
} from "@/lib/junction/signature";
import type { JunctionEventEnvelope } from "@/lib/junction/types";

/**
 * Webhook do Junction (ex-Vital).
 *
 * Fluxo:
 *   1. Lê o body cru e os headers Svix.
 *   2. Verifica a assinatura → 401 se inválida.
 *   3. INSERT em `webhook_events` com status='received'. UNIQUE(provider, event_id)
 *      garante idempotência. Se já estava 'processed', retorna 200 sem reprocessar.
 *   4. Roda `processJunctionEvent` (handler puro).
 *   5. Atualiza status final ('processed' | 'skipped' | 'error').
 *   6. Retorna 200 quando o evento foi recebido com assinatura válida — mesmo
 *      em casos `skipped` o evento já está logado e Junction não deve retentar.
 *      Falhas verdadeiras de infra retornam 5xx pra Junction retentar.
 *
 * Docs: https://docs.tryvital.io/api-reference/webhooks
 */

const PROVIDER = "junction" as const;

interface SupabasePostgrestError {
  code?: string;
  message: string;
}

interface WebhookEventStub {
  id: string;
  status: string;
}

export async function POST(request: NextRequest) {
  const secret = process.env.JUNCTION_WEBHOOK_SECRET;
  const devBypass = process.env.JUNCTION_DEV_BYPASS_SIGNATURE === "true";

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("[junction-webhook] JUNCTION_WEBHOOK_SECRET not configured in production");
      return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
    }
    if (!devBypass) {
      console.warn(
        "[junction-webhook] dev mode: set JUNCTION_DEV_BYPASS_SIGNATURE=true to allow unsigned webhooks",
      );
      return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
    }
  }

  const rawBody = await request.text();
  const svixId = request.headers.get("svix-id");

  let envelope: JunctionEventEnvelope;
  if (secret) {
    try {
      envelope = verifyJunctionSignature({
        rawBody,
        headers: request.headers,
        secret,
      });
    } catch (err) {
      if (err instanceof JunctionSignatureError) {
        return NextResponse.json({ error: err.message }, { status: 401 });
      }
      throw err;
    }
  } else {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    if (!isEnvelope(parsed)) {
      return NextResponse.json({ error: "malformed_envelope" }, { status: 400 });
    }
    envelope = parsed;
  }

  if (!svixId) {
    return NextResponse.json({ error: "missing_svix_id" }, { status: 400 });
  }

  const supabase = asJunctionClient(createAdminClient());

  const insertRow: WebhookEventInsert = {
    provider: PROVIDER,
    event_id: svixId,
    event_type: envelope.event_type,
    user_id: envelope.user_id,
    payload: envelope,
    status: "received",
  };

  // 1) UNIQUE(provider, event_id) garante que só o primeiro request com esse
  //    svix-id cria a linha. Se já existir, capturamos a violação e tratamos.
  const { data: insertedRaw, error: insertError } = await supabase
    .from("webhook_events")
    .insert(insertRow)
    .select("id, status")
    .single();

  let eventRowId: string;

  if (insertError) {
    if (!isUniqueViolation(insertError)) {
      console.error("[junction-webhook] insert failed", insertError);
      return NextResponse.json({ error: "internal" }, { status: 500 });
    }

    // 2) Linha já existe — pode ser retry pós-falha nossa.
    const { data: existingRaw, error: selectError } = await supabase
      .from("webhook_events")
      .select("id, status")
      .eq("provider", PROVIDER)
      .eq("event_id", svixId)
      .maybeSingle();

    const existing = existingRaw as WebhookEventStub | null;
    if (selectError || !existing) {
      console.error("[junction-webhook] race on existing row", selectError);
      return NextResponse.json({ error: "internal" }, { status: 500 });
    }

    if (existing.status === "processed") {
      return NextResponse.json({ ok: true, idempotent: true });
    }
    eventRowId = existing.id;
  } else {
    eventRowId = (insertedRaw as WebhookEventStub).id;
  }

  // 3) Handler puro.
  const result = await processJunctionEvent(envelope, supabase);

  // 4) Atualiza status final.
  const updateRow: WebhookEventUpdate = {
    status: result.status,
    patient_id: result.patient_id ?? null,
    error: result.error ?? result.reason ?? null,
    processed_at: new Date().toISOString(),
  };
  const { error: updateError } = await supabase
    .from("webhook_events")
    .update(updateRow)
    .eq("id", eventRowId);

  if (updateError) {
    console.error("[junction-webhook] status update failed", updateError);
    // Não derruba a resposta — o trabalho já foi feito; só o log ficou stale.
  }

  if (result.status === "error") {
    return NextResponse.json({ error: result.error ?? "handler_error" }, { status: 500 });
  }

  // Trigger achievement check AFTER persist — apenas eventos efetivamente processados
  if (result.status === "processed" && result.patient_id) {
    try {
      const { checkAchievements } = await import("@/lib/achievements/check");
      await checkAchievements(supabase, result.patient_id, ["wearables"]);
    } catch (err) {
      console.error("[achievements] wearables trigger falhou", err);
    }
  }

  return NextResponse.json({
    ok: true,
    status: result.status,
    ...(result.reason ? { reason: result.reason } : {}),
  });
}

function isUniqueViolation(err: SupabasePostgrestError): boolean {
  return err.code === "23505";
}

function isEnvelope(value: unknown): value is JunctionEventEnvelope {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.event_type === "string" && typeof v.user_id === "string" && "data" in v;
}
