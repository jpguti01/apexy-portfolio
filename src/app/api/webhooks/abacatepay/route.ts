import { createHash } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifySignature } from "@/lib/abacatepay/verify-signature";
import { parseSubscriptionExternalId } from "@/lib/abacatepay/external-id";
import { parseChangeFeeExternalId, processChangeFeePayment } from "@/lib/specialist/process-change";
import { parseBundleExternalId } from "@/lib/marketplace/external-id";
import {
  parseAssistantExternalId,
  computeAssistantPeriodEnd,
  APEX_ASSISTENTE_PLAN_KEY,
} from "@/lib/marketplace/apex-assistente";
import { processBundlePayment } from "@/lib/marketplace/process-bundle-payment";
import type { Tier } from "@/lib/tiers";
import { runProMatching } from "@/lib/matching/run-pro-matching";
import { awardPointsSafe } from "@/lib/rewards";
import { verifySharedSecret } from "@/lib/security/signed-integration";
import { calculateLateFeesBrl } from "@/lib/payments/amounts";
import type { TablesUpdate } from "@/types/database";

// Webhook AbacatePay.
// Docs: https://docs.abacatepay.com/pages/webhooks
// Segurança em 2 camadas:
//   1) ?webhookSecret=... na query string
//   2) X-Webhook-Signature: HMAC-SHA256 do raw body com o mesmo secret
//
// Usa createAdminClient (service_role) porque webhook é server-to-server
// sem cookies de auth — RLS bloquearia UPDATE em payments com anon role.
// A autenticação real do request vem das 2 camadas acima.

const SECRET = process.env.ABACATEPAY_WEBHOOK_SECRET;

// AbacatePay v2 webhook payload (formato real observado em prod 2026-04-29):
//   transparent.completed/refunded/disputed:
//     { event, apiVersion, devMode, data: { transparent: {id, externalId, status, ...}, customer, payerInformation } }
//   checkout.completed/refunded/disputed (futuramente):
//     { event, ..., data: { checkout: {...}, customer, ... } }
// Extraímos o id da entidade dentro de data[<resource>].id baseado no prefix do event.
interface AbacatePayWebhookBody {
  id?: string;
  event: string;
  apiVersion: number;
  devMode: boolean;
  data: {
    // `amount` é o valor EFETIVAMENTE liquidado em centavos. Pra boleto pago após
    // o vencimento, vem com juros+multa somados. Pra PIX, é sempre igual ao charge.
    transparent?: { id: string; externalId?: string | null; status?: string; amount?: number };
    checkout?: { id: string; externalId?: string | null; status?: string; amount?: number };
    [k: string]: unknown;
  };
}

// Mapeia events da AbacatePay pro status interno em `payments.status`.
// Boleto adiciona 'expired' — vencimento + grace period passaram, cobrança
// não é mais pagável. Não dispara side effects (tier não muda, subscription
// não ativa), só registra estado terminal.
const STATUS_MAP: Record<string, "paid" | "cancelled" | "expired"> = {
  "transparent.completed": "paid",
  "transparent.refunded": "cancelled",
  "transparent.disputed": "cancelled",
  "transparent.expired": "expired",
  "checkout.completed": "paid",
  "checkout.refunded": "cancelled",
  "checkout.disputed": "cancelled",
  "checkout.lost": "expired",
};

export async function POST(request: NextRequest) {
  if (!SECRET) {
    console.error("[abacatepay-webhook] ABACATEPAY_WEBHOOK_SECRET not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  // 1) Token na query string
  const querySecret = request.nextUrl.searchParams.get("webhookSecret");
  if (!verifySharedSecret(querySecret, SECRET)) {
    console.error("[abacatepay-webhook] query secret mismatch", {
      received: querySecret ? `${querySecret.slice(0, 4)}...` : "(none)",
    });
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2) Auth do body — AbacatePay v2 envia o webhook secret em TEXTO PURO no
  //    header `x-webhook-secret` (descoberto via forensics 2026-05-13).
  //    HMAC fica como segundo gate pra compat com v1. Aceita se qualquer um
  //    dos dois bater. Replay attack mitigado por idempotência (UNIQUE em
  //    payments + status guard atomic check-then-update).
  const rawBody = await request.text();
  const sigHeader = request.headers.get("x-webhook-signature") ?? "";
  const secretHeader = request.headers.get("x-webhook-secret") ?? "";
  const headerSecretValid = verifySharedSecret(secretHeader, SECRET);
  const hmacValid = verifySignature(rawBody, sigHeader);

  if (!headerSecretValid && !hmacValid) {
    console.error("[abacatepay-webhook] HMAC signature invalid", {
      sigHeader: sigHeader ? `${sigHeader.slice(0, 8)}...` : "(none)",
      bodyLen: rawBody.length,
    });

    // Forensics expandido (temporario, pra debug): mostra hashes truncados
    // dos HMACs esperados vs recebido, sem expor secrets ou body bruto.
    let forensics: Record<string, string | number | Record<string, string>> = {};
    try {
      const { createHash, createHmac } = await import("node:crypto");
      const payloadHash = createHash("sha256").update(rawBody).digest("hex");

      const pubKey = process.env.ABACATEPAY_PUBLIC_KEY ?? "";
      const wsSecret = process.env.ABACATEPAY_WEBHOOK_SECRET ?? "";

      const expV1Base64 = pubKey
        ? createHmac("sha256", pubKey).update(Buffer.from(rawBody, "utf8")).digest("base64")
        : "";
      const expV1Hex = pubKey
        ? createHmac("sha256", pubKey).update(Buffer.from(rawBody, "utf8")).digest("hex")
        : "";
      const expV2Base64 = wsSecret
        ? createHmac("sha256", wsSecret).update(Buffer.from(rawBody, "utf8")).digest("base64")
        : "";
      const expV2Hex = wsSecret
        ? createHmac("sha256", wsSecret).update(Buffer.from(rawBody, "utf8")).digest("hex")
        : "";

      // Lista todos headers x-* pra ver se a signature vem com outro nome
      const xHeaders: Record<string, string> = {};
      request.headers.forEach((value, key) => {
        if (key.toLowerCase().startsWith("x-") || key.toLowerCase().includes("signature")) {
          xHeaders[key] = value.length > 40 ? `${value.slice(0, 20)}...(${value.length})` : value;
        }
      });

      forensics = {
        sig_len: sigHeader.length,
        sig_first16: sigHeader.slice(0, 16),
        sig_last8: sigHeader.slice(-8),
        body_first50: rawBody.slice(0, 50),
        body_last20: rawBody.slice(-20),
        expV1_b64_first16: expV1Base64.slice(0, 16),
        expV1_hex_first16: expV1Hex.slice(0, 16),
        expV1_len_b64: expV1Base64.length,
        expV2_b64_first16: expV2Base64.slice(0, 16),
        expV2_hex_first16: expV2Hex.slice(0, 16),
        expV2_len_b64: expV2Base64.length,
        pub_key_len: pubKey.length,
        ws_secret_len: wsSecret.length,
        x_headers: xHeaders,
      };

      const auditAdmin = createAdminClient();
      await auditAdmin.from("webhook_audit_log").insert({
        provider: "abacatepay",
        event: "(invalid_signature)",
        signature_ok: false,
        payload_hash: payloadHash,
        status_code: 401,
        response_summary: "Invalid signature",
      });
      await auditAdmin.from("admin_alerts").insert({
        kind: "webhook_signature_invalid",
        severity: "critical",
        message: "Webhook AbacatePay com assinatura inválida — verificar forensics no payload.",
        payload: JSON.parse(JSON.stringify({ payload_hash: payloadHash, body_len: rawBody.length, forensics })),
      });
    } catch (auditErr) {
      console.error("[abacatepay-webhook] audit log failed", auditErr);
    }
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let body: AbacatePayWebhookBody;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { event, data } = body;
  console.log("[abacatepay-webhook] received", { event, devMode: body.devMode });

  // Extrai chargeId + externalId da estrutura aninhada (data.<resource>.id).
  // Suporta transparent (PIX one-off) e checkout (futuramente).
  const resource = data?.transparent ?? data?.checkout;
  const chargeId = resource?.id;
  const externalId = resource?.externalId ?? null;

  if (!chargeId) {
    console.warn("[abacatepay-webhook] no charge id in payload", { event, dataKeys: Object.keys(data ?? {}) });
    return NextResponse.json({ ok: true, skipped: "no charge id" });
  }

  const newPaymentStatus = STATUS_MAP[event];
  if (!newPaymentStatus) {
    return NextResponse.json({ ok: true, skipped: event });
  }

  const supabase = createAdminClient();

  // Early branch: Apex Assistente subscriptions (Sprint 4 marketplace).
  // Diferente dos outros caminhos, NÃO depende de payments row — atualiza
  // direto doctor_subscriptions e loga event em doctor_subscription_events.
  const parsedAssistant = parseAssistantExternalId(externalId);
  if (parsedAssistant) {
    const eventId = body.id ?? `${event}:${chargeId}:${parsedAssistant.periodN}`;
    const claim = await claimBillingWebhookEvent(supabase, {
      provider: "abacatepay",
      eventId,
      eventType: event,
      payloadHash: createHash("sha256").update(rawBody).digest("hex"),
    });

    if (claim === "duplicate") {
      return NextResponse.json({ ok: true, skipped: "already_processed", event });
    }
    if (claim === "processing") {
      return NextResponse.json({ ok: true, skipped: "already_processing", event }, { status: 202 });
    }
    if (claim === "error") {
      return NextResponse.json({ error: "idempotency_failed" }, { status: 500 });
    }

    const response = await handleApexAssistantWebhook(supabase, {
      subscriptionId: parsedAssistant.subscriptionId,
      periodN: parsedAssistant.periodN,
      chargeId,
      eventName: event,
      newStatus: newPaymentStatus,
    });
    await markBillingWebhookEvent(
      supabase,
      "abacatepay",
      eventId,
      response.status < 400 ? "processed" : "failed",
    );
    return response;
  }

  // Detecta tipo da cobrança pelo external_id:
  // - prefixo `sub_<tier>_<patientId>_<ts>` → upgrade de assinatura paciente
  // - prefixo `sub_doctor_<tier>_<doctorId>_<ts>` → upgrade de assinatura doctor
  // - prefixo `change_fee_<patientId>_<ts>` → taxa de troca antecipada de especialista
  // - sem prefixo → cobrança de consulta (appointment_id na coluna)
  const parsed = parseSubscriptionExternalId(externalId);
  const isSubscription = parsed !== null;
  const changeFeePatientId = parseChangeFeeExternalId(externalId);
  const isChangeFee = changeFeePatientId !== null;
  const parsedBundle = parseBundleExternalId(externalId);
  const isBundle = parsedBundle !== null;

  // Step 1: SELECT antes de mutar — permite cross-check + idempotência.
  const { data: paymentRow, error: fetchError } = await supabase
    .from("payments")
    .select("id, appointment_id, status, external_id, billing_period, subscription_id, amount, checkout_amount_cents, payment_method")
    .eq("abacatepay_id", chargeId)
    .single();

  if (fetchError || !paymentRow) {
    console.error("[abacatepay-webhook] payment lookup failed", { chargeId, fetchError });
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  // Step 2: cross-check externalId.
  // - Subscription: compara contra payments.external_id
  // - Consulta: compara contra payments.appointment_id (legado)
  if (externalId) {
    const stored =
      isSubscription || isBundle
        ? paymentRow.external_id
        : paymentRow.appointment_id;
    if (stored && stored !== externalId) {
      console.error("[abacatepay-webhook] externalId mismatch", {
        received: externalId,
        stored,
        kind: isBundle ? "bundle" : isSubscription ? parsed!.kind : "appointment",
      });
      return NextResponse.json({ error: "Reference mismatch" }, { status: 409 });
    }
  }

  // Step 3: idempotência.
  if (paymentRow.status === newPaymentStatus) {
    return NextResponse.json({
      ok: true,
      skipped: "already processed",
      event,
      paymentStatus: newPaymentStatus,
    });
  }

  // Step 4: ATOMIC update — UPDATE ... WHERE status='pending' RETURNING.
  // Mitiga A3.2 do review: 2 webhooks duplicados (re-entrega) podem passar
  // o check de idempotência simultaneamente entre Step 1 (SELECT) e Step 4
  // (UPDATE). O WHERE current status garante que apenas 1 processa.
  //
  // late_fees_amount: AbacatePay envia `data.transparent.amount` em centavos com
  // o valor EFETIVAMENTE liquidado. Pra boleto pago após vencimento, esse valor
  // > do que cobramos (inclui juros+multa). Calculamos o delta e gravamos.
  //
  // New rows use checkout_amount_cents. A documented fallback handles rows
  // created before that canonical field existed.
  let lateFeesReais = 0;
  if (
    newPaymentStatus === "paid" &&
    paymentRow.payment_method === "boleto" &&
    typeof data.transparent?.amount === "number"
  ) {
    lateFeesReais = calculateLateFeesBrl(data.transparent.amount, {
      amount: paymentRow.amount,
      checkoutAmountCents: paymentRow.checkout_amount_cents,
      subscriptionId: paymentRow.subscription_id,
    });
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from("payments")
    .update({
      status: newPaymentStatus,
      ...(newPaymentStatus === "paid" ? { paid_at: new Date().toISOString() } : {}),
      ...(lateFeesReais > 0 ? { late_fees_amount: lateFeesReais } : {}),
    })
    .eq("id", paymentRow.id)
    .eq("status", paymentRow.status) // ← atomic check-then-update
    .select("id");

  if (updateError) {
    console.error("[abacatepay-webhook] payment update failed", updateError);
    return NextResponse.json({ error: "Payment update failed" }, { status: 500 });
  }

  if (!updatedRows || updatedRows.length === 0) {
    // Outro webhook concorrente já processou — idempotência atomic
    return NextResponse.json({
      ok: true,
      skipped: "concurrent_processed",
      event,
      paymentStatus: newPaymentStatus,
    });
  }

  // Step 5: side effects por tipo

  // 'expired' (boleto vencido sem pagamento) é estado terminal sem side effects.
  // Subscription não ativa, tier não muda, appointment não confirma.
  // Registra apenas um alerta de baixa severidade pra follow-up admin.
  if (newPaymentStatus === "expired") {
    const kind = isBundle ? "bundle" : isSubscription ? (parsed!.kind === "doctor" ? "doctor_subscription" : "subscription") : isChangeFee ? "change_fee" : "appointment";
    const alertKind = paymentRow.payment_method === "boleto" ? "boleto_expired" : "payment_expired";
    const expiredLabel = paymentRow.payment_method === "boleto" ? "Boleto expirou" : "Cobranca expirou";
    await supabase
      .from("admin_alerts")
      .insert({
        kind: alertKind,
        severity: "info",
        message: `${expiredLabel} sem pagamento (${kind}). Charge ${chargeId}.`,
        payload: { charge_id: chargeId, external_id: externalId, kind, payment_id: paymentRow.id },
      })
      .then(({ error }) => {
        if (error) console.error("[abacatepay-webhook] expired alert insert failed", error);
      });
    return NextResponse.json({ ok: true, event, paymentStatus: "expired", kind });
  }

  // Bundle (marketplace) — ativa subscription, assignments, earnings
  if (isBundle && parsedBundle && paymentRow.subscription_id && newPaymentStatus === "paid") {
    const subId = paymentRow.subscription_id;
    const result = await processBundlePayment(supabase, subId, paymentRow.id);
    if (!result.ok) {
      console.error("[abacatepay-webhook] bundle processing failed", result.reason);
      return NextResponse.json({ error: result.reason }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      event,
      paymentStatus: newPaymentStatus,
      kind: "bundle",
      subscriptionId: parsedBundle.subscriptionId,
    });
  }

  // Bundle (cancellation — refund/dispute)
  if (isBundle && parsedBundle && paymentRow.subscription_id && newPaymentStatus === "cancelled") {
    const subId = paymentRow.subscription_id;
    await supabase
      .from("patient_subscriptions")
      .update({ status: "canceled" })
      .eq("id", subId);
    await supabase
      .from("specialist_assignments")
      .update({ ended_at: new Date().toISOString(), end_reason: "cancellation" })
      .eq("subscription_id", subId)
      .is("ended_at", null);
    await supabase
      .from("admin_alerts")
      .insert({
        kind: event.endsWith(".refunded") ? "bundle_refund" : "bundle_dispute",
        severity: "warning",
        message: `Bundle subscription ${subId} ${event.endsWith(".refunded") ? "estornada" : "disputada"} — equipe encerrada.`,
        payload: { subscription_id: subId, charge_id: chargeId, event },
      });
    return NextResponse.json({
      ok: true,
      event,
      paymentStatus: newPaymentStatus,
      kind: "bundle_cancelled",
    });
  }

  // Change fee: paciente Master pagou taxa de troca antecipada de especialista.
  // Executa o change (end old assignment, insert new, update assigned_doctor_id).
  if (isChangeFee) {
    if (newPaymentStatus === "paid" && changeFeePatientId) {
      const result = await processChangeFeePayment(supabase, changeFeePatientId);
      if (!result.ok) {
        console.error("[abacatepay-webhook] change fee processing failed", result.error);
      } else {
        console.log("[abacatepay-webhook] change fee processed", {
          patient: changeFeePatientId,
          newDoctor: result.newDoctorId,
        });
      }
    }
    return NextResponse.json({
      ok: true,
      event,
      paymentStatus: newPaymentStatus,
      kind: "change_fee",
    });
  }

  if (isSubscription) {
    const { kind, tier, ownerId } = parsed!;

    if (kind === "doctor") {
      if (newPaymentStatus === "paid") {
        const { data: currentDoctor } = await supabase
          .from("doctors")
          .select("subscription_tier, subscription_expires_at")
          .eq("id", ownerId)
          .maybeSingle();

        const fromTier = (currentDoctor?.subscription_tier as Tier | null) ?? null;
        const currentExpiresAt = (currentDoctor as { subscription_expires_at?: string | null } | null)
          ?.subscription_expires_at ?? null;

        const now = new Date();
        const baseDate = currentExpiresAt && new Date(currentExpiresAt) > now
          ? new Date(currentExpiresAt)
          : now;
        const newExpiresAt = new Date(baseDate.getTime());
        const periodDays = paymentRow.billing_period === "yearly" ? 365 : 30;
        newExpiresAt.setDate(newExpiresAt.getDate() + periodDays);

        const { error: tierError } = await supabase
          .from("doctors")
          .update({
            subscription_tier: tier,
            ...(currentDoctor?.subscription_tier === tier ? {} : { subscription_started_at: now.toISOString() }),
            subscription_expires_at: newExpiresAt.toISOString(),
          })
          .eq("id", ownerId);

        if (tierError) {
          console.error("[abacatepay-webhook] doctor tier update failed", tierError);
          return NextResponse.json({ error: "Tier update failed" }, { status: 500 });
        }

        const reason: "signup" | "upgrade" =
          !fromTier || fromTier === "free" ? "signup" : "upgrade";
        await supabase
          .from("doctor_subscription_events")
          .insert({
            doctor_id: ownerId,
            from_tier: fromTier,
            to_tier: tier,
            reason,
            notes: `paid via abacatepay (charge ${chargeId})`,
          })
          .then(({ error }) => {
            if (error) console.error("[abacatepay-webhook] doctor_subscription_events insert failed", error);
          });

        // Apex Rewards — conversão de referral. Só dispara em signup (primeira
        // assinatura paga). Se há row em doctor_referrals com status pending|registered
        // pro profile desse doctor, marca como converted e pontua o referrer.
        if (reason === "signup") {
          const { data: doctorWithProfile } = await supabase
            .from("doctors")
            .select("profile_id")
            .eq("id", ownerId)
            .maybeSingle();
          if (doctorWithProfile?.profile_id) {
            const { data: refRow } = await supabase
              .from("doctor_referrals")
              .select("id, referrer_doctor_id, reward_paid")
              .eq("referred_profile_id", doctorWithProfile.profile_id)
              .in("status", ["pending", "registered"])
              .maybeSingle();
            if (refRow && !refRow.reward_paid) {
              await supabase
                .from("doctor_referrals")
                .update({
                  status: "converted",
                  converted_at: new Date().toISOString(),
                  reward_paid: true,
                })
                .eq("id", refRow.id);
              await awardPointsSafe({
                doctorId: refRow.referrer_doctor_id,
                action: "referral_converted",
                referenceId: refRow.id,
                metadata: { referred_doctor_id: ownerId },
              });
            }
          }
        }
      }

      if (newPaymentStatus === "cancelled") {
        const alertKind = event.endsWith(".refunded") ? "doctor_subscription_refund" : "doctor_subscription_dispute";
        console.error(
          `[abacatepay-webhook] DOCTOR_SUBSCRIPTION_${event.endsWith(".refunded") ? "REFUNDED" : "DISPUTED"} ` +
            `doctorId=${ownerId} tier=${tier} chargeId=${chargeId}.`
        );
        await supabase
          .from("admin_alerts")
          .insert({
            kind: alertKind,
            severity: "warning",
            message: `Doctor subscription ${tier} (doctor ${ownerId}) ${event.endsWith(".refunded") ? "estornada" : "disputada"}. Avaliar tier manualmente em /admin/set-tier.`,
            payload: { doctor_id: ownerId, tier, charge_id: chargeId, event },
          })
          .then(({ error }) => {
            if (error) console.error("[abacatepay-webhook] admin_alerts insert failed", error);
          });
      }
      return NextResponse.json({ ok: true, event, paymentStatus: newPaymentStatus, kind: "doctor_subscription", tier });
    }

    // kind === "patient" — código original
    if (newPaymentStatus === "paid") {
      const { data: currentPatient } = await supabase
        .from("patients")
        .select("subscription_tier, subscription_expires_at")
        .eq("id", ownerId)
        .maybeSingle();

      const fromTier = (currentPatient?.subscription_tier as Tier | null) ?? null;
      const currentExpiresAt = (currentPatient as { subscription_expires_at?: string | null } | null)
        ?.subscription_expires_at ?? null;

      const now = new Date();
      const baseDate = currentExpiresAt && new Date(currentExpiresAt) > now
        ? new Date(currentExpiresAt)
        : now;
      const newExpiresAt = new Date(baseDate.getTime());
      const periodDays = paymentRow.billing_period === "yearly" ? 365 : 30;
      newExpiresAt.setDate(newExpiresAt.getDate() + periodDays);

      const { error: tierError } = await supabase
        .from("patients")
        .update({
          subscription_tier: tier,
          ...(currentPatient?.subscription_tier === tier ? {} : { subscription_started_at: now.toISOString() }),
          subscription_expires_at: newExpiresAt.toISOString(),
        })
        .eq("id", ownerId);

      if (tierError) {
        console.error("[abacatepay-webhook] subscription tier update failed", tierError);
        return NextResponse.json({ error: "Tier update failed" }, { status: 500 });
      }

      const reason: "signup" | "upgrade" =
        !fromTier || fromTier === "free" ? "signup" : "upgrade";
      await supabase
        .from("subscription_events")
        .insert({
          patient_id: ownerId,
          from_tier: fromTier,
          to_tier: tier,
          reason,
          notes: `paid via abacatepay (charge ${chargeId})`,
        } as never)
        .then(({ error }) => {
          if (error) console.error("[abacatepay-webhook] subscription_events insert failed", error);
        });

      // Specialist assignment side effects:
      // - Pro: auto-match silencioso (algoritmo escolhe nutri com menos load)
      // - Master: seta flag pra wizard de seleção no próximo load do app
      if (tier === "pro") {
        const result = await runProMatching(supabase, ownerId, paymentRow.id);
        console.log("[abacatepay-webhook] pro auto-match", { patient: ownerId, result });
      }
      if (tier === "master") {
        // Distingue signup vs renovacao: renovacao mantém o doctor atribuido;
        // signup força wizard de selecao. Se for renovacao com pending_change,
        // executa a troca agora (gratis, e' o momento natural).
        const { data: patientNow } = await supabase
          .from("patients")
          .select("pending_change_doctor_id")
          .eq("id", ownerId)
          .maybeSingle();

        const { count: activeMasterCount } = await supabase
          .from("specialist_assignments")
          .select("id", { count: "exact", head: true })
          .eq("patient_id", ownerId)
          .eq("tier", "master")
          .is("ended_at", null);

        const hasCompleteMasterDuo = (activeMasterCount ?? 0) >= 2;

        if (hasCompleteMasterDuo && patientNow?.pending_change_doctor_id) {
          // Renovacao + pending change → executa troca grátis agora
          const { processChangeFeePayment } = await import("@/lib/specialist/process-change");
          const result = await processChangeFeePayment(supabase, ownerId);
          console.log("[abacatepay-webhook] master renewal + pending change applied", {
            patient: ownerId,
            result,
          });
        } else if (!hasCompleteMasterDuo) {
          // Signup novo: forca wizard
          await supabase
            .from("patients")
            .update({ needs_master_selection: true })
            .eq("id", ownerId)
            .then(({ error }) => {
              if (error) console.error("[abacatepay-webhook] master selection flag failed", error);
            });
        } else {
          await supabase
            .from("patients")
            .update({ needs_master_selection: false })
            .eq("id", ownerId)
            .then(({ error }) => {
              if (error) console.error("[abacatepay-webhook] master selection flag cleanup failed", error);
            });
        }
        // Renovacao sem pending_change: sem side effect — doctor atual segue
      }
    }

    if (newPaymentStatus === "cancelled") {
      const alertKind = event.endsWith(".refunded") ? "subscription_refund" : "subscription_dispute";
      console.error(
        `[abacatepay-webhook] SUBSCRIPTION_DISPUTED_OR_REFUNDED ` +
        `event=${event} patientId=${ownerId} tier=${tier} chargeId=${chargeId}. ` +
        `Manual action required: review and adjust tier via /admin/set-tier if appropriate.`
      );
      await supabase
        .from("admin_alerts")
        .insert({
          kind: alertKind,
          severity: "warning",
          message: `Subscription ${tier} (paciente ${ownerId}) ${event.endsWith(".refunded") ? "estornada" : "disputada"}. Avaliar tier manualmente em /admin/set-tier.`,
          payload: { patient_id: ownerId, tier, charge_id: chargeId, event },
        })
        .then(({ error }) => {
          if (error) console.error("[abacatepay-webhook] admin_alerts insert failed", error);
        });
    }
    return NextResponse.json({ ok: true, event, paymentStatus: newPaymentStatus, kind: "subscription", tier });
  }

  // Tipo: consulta (legado)
  if (newPaymentStatus === "paid") {
    if (paymentRow.appointment_id) {
      const { error: apptError } = await supabase
        .from("appointments")
        .update({ status: "confirmed" })
        .eq("id", paymentRow.appointment_id);
      if (apptError) {
        console.error("[abacatepay-webhook] appointment confirm failed", apptError);
        return NextResponse.json({ error: "Appointment update failed" }, { status: 500 });
      }

      // Apex Rewards — pontuação por consulta paga (fire-and-forget, não bloqueia
      // resposta do webhook). Idempotência via reference_id (appointment_id).
      const { data: appt } = await supabase
        .from("appointments")
        .select("doctor_id, patient_id")
        .eq("id", paymentRow.appointment_id)
        .maybeSingle();
      if (appt?.doctor_id) {
        await awardPointsSafe({
          doctorId: appt.doctor_id,
          action: "consultation_paid",
          referenceId: paymentRow.appointment_id,
        });
      }

      // Trigger achievement check AFTER appointment is confirmed
      if (appt?.patient_id) {
        try {
          const { checkAchievements } = await import("@/lib/achievements/check");
          await checkAchievements(supabase, appt.patient_id, ["journey"]);
        } catch (err) {
          console.error("[achievements] journey trigger falhou", err);
        }
      }
    }
  }

  if (newPaymentStatus === "cancelled" && paymentRow.appointment_id) {
    const { data: appt, error: cancelError } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", paymentRow.appointment_id)
      .select("slot_id")
      .single();

    if (cancelError) {
      console.error("[abacatepay-webhook] appointment cancel failed", cancelError);
      return NextResponse.json({ error: "Appointment update failed" }, { status: 500 });
    }

    if (appt?.slot_id) {
      const { error: slotError } = await supabase
        .from("available_slots")
        .update({ is_available: true })
        .eq("id", appt.slot_id);
      if (slotError) {
        console.error("[abacatepay-webhook] slot release failed", slotError);
      }
    }
  }

  return NextResponse.json({ ok: true, event, paymentStatus: newPaymentStatus, kind: "appointment" });
}

// ─── Apex Assistente (Sprint 4) ──────────────────────────────────────────────

interface ApexAssistantWebhookParams {
  subscriptionId: string;
  periodN: number;
  chargeId: string;
  eventName: string;
  newStatus: string;
}

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * Atualiza doctor_subscriptions baseado no evento da charge:
 *   - PAID → status=active, current_period_end = now + 30d
 *   - CANCELLED/EXPIRED → status=past_due (cron decide quando virar canceled)
 *   - REFUNDED → status=canceled
 *
 * Idempotência: re-rodar não duplica nada (current_period_end só atualiza
 * pra frente; event log usa upsert via charge_id no payload).
 */
async function handleApexAssistantWebhook(
  supabase: AdminClient,
  params: ApexAssistantWebhookParams,
): Promise<NextResponse> {
  const { subscriptionId, periodN, chargeId, eventName, newStatus } = params;

  const { data: sub, error: fetchErr } = await supabase
    .from("doctor_subscriptions")
    .select("id, doctor_id, status, current_period_end, plan")
    .eq("id", subscriptionId)
    .maybeSingle();

  if (fetchErr || !sub) {
    console.error("[abacatepay-webhook/apex-assistente] subscription not found", { subscriptionId, fetchErr });
    return NextResponse.json({ error: "subscription_not_found" }, { status: 404 });
  }

  if (sub.plan !== APEX_ASSISTENTE_PLAN_KEY) {
    console.error("[abacatepay-webhook/apex-assistente] plan mismatch", { expected: APEX_ASSISTENTE_PLAN_KEY, got: sub.plan });
    return NextResponse.json({ error: "plan_mismatch" }, { status: 409 });
  }

  let newSubStatus: string | null = null;
  let newPeriodEnd: string | null | undefined = undefined;
  let eventType: string;

  if (newStatus === "paid") {
    newSubStatus = "active";
    // Renovação: estende a partir do period_end atual se ainda futuro, senão agora
    const baseDate =
      sub.current_period_end && new Date(sub.current_period_end).getTime() > Date.now()
        ? new Date(sub.current_period_end)
        : new Date();
    newPeriodEnd = computeAssistantPeriodEnd(baseDate).toISOString();
    eventType = periodN === 1 ? "subscription_activated" : "subscription_renewed";
  } else if (eventName.endsWith(".refunded")) {
    newSubStatus = "canceled";
    eventType = "refunded";
  } else if (newStatus === "cancelled" || newStatus === "expired") {
    // Charge falhou — vira past_due (cron decide grace period)
    newSubStatus = sub.status === "pending" ? "canceled" : "past_due";
    eventType = "charge_failed";
  } else {
    eventType = `charge_${newStatus}`;
  }

  const updatePayload: TablesUpdate<"doctor_subscriptions"> = { updated_at: new Date().toISOString() };
  if (newSubStatus !== null) updatePayload.status = newSubStatus;
  if (newPeriodEnd !== undefined) updatePayload.current_period_end = newPeriodEnd;

  if (newSubStatus !== null || newPeriodEnd !== undefined) {
    const { error: updateErr } = await supabase
      .from("doctor_subscriptions")
      .update(updatePayload)
      .eq("id", subscriptionId);
    if (updateErr) {
      console.error("[abacatepay-webhook/apex-assistente] update failed", updateErr);
      return NextResponse.json({ error: "update_failed", detail: updateErr.message }, { status: 500 });
    }
  }

  console.log("[abacatepay-webhook/apex-assistente] event processed", {
    subscriptionId,
    eventType,
    chargeId,
    abacatepayEvent: eventName,
    period: periodN,
    newStatus: newSubStatus,
    newPeriodEnd,
  });

  return NextResponse.json({
    ok: true,
    event: eventName,
    kind: "apex_assistente",
    subscription_id: subscriptionId,
    new_status: newSubStatus,
    new_period_end: newPeriodEnd,
  });
}

type BillingWebhookClaim = "claimed" | "duplicate" | "processing" | "error";

async function claimBillingWebhookEvent(
  supabase: AdminClient,
  input: {
    provider: string;
    eventId: string;
    eventType: string;
    payloadHash: string;
  },
): Promise<BillingWebhookClaim> {
  const { error } = await supabase.from("billing_webhook_events").insert({
    provider: input.provider,
    event_id: input.eventId,
    event_type: input.eventType,
    payload_hash: input.payloadHash,
    status: "processing",
  });

  if (!error) return "claimed";
  if ((error as { code?: string }).code !== "23505") {
    console.error("[abacatepay-webhook] idempotency claim failed", error);
    return "error";
  }

  const { data: existing, error: fetchError } = await supabase
    .from("billing_webhook_events")
    .select("status")
    .eq("provider", input.provider)
    .eq("event_id", input.eventId)
    .maybeSingle();

  if (fetchError || !existing) return "error";
  if (existing.status !== "failed") {
    return existing.status === "processing" ? "processing" : "duplicate";
  }

  const { data: retried, error: retryError } = await supabase
    .from("billing_webhook_events")
    .update({
      status: "processing",
      payload_hash: input.payloadHash,
      updated_at: new Date().toISOString(),
    })
    .eq("provider", input.provider)
    .eq("event_id", input.eventId)
    .eq("status", "failed")
    .select("id")
    .maybeSingle();

  if (retryError) return "error";
  return retried ? "claimed" : "processing";
}

async function markBillingWebhookEvent(
  supabase: AdminClient,
  provider: string,
  eventId: string,
  status: "processed" | "failed",
) {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("billing_webhook_events")
    .update({ status, processed_at: now, updated_at: now })
    .eq("provider", provider)
    .eq("event_id", eventId);

  if (error) console.error("[abacatepay-webhook] idempotency finalization failed", error);
}
