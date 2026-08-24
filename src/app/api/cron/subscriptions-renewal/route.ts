/**
 * Cron diário (03:00 UTC ≈ 00:00 ART): processa renovações de bundle
 * subscriptions e cancela inadimplentes.
 *
 * Pra cada subscription active com next_charge_at <= now():
 *  - Cria novo payment + PIX via AbacatePay (status=pending)
 *  - O webhook ativa quando paciente pagar
 *
 * Pra subscriptions com current_period_end + 5d < now() ainda active:
 *  - Status='canceled'
 *  - Especialista assignments ended_at=now, end_reason='cancellation'
 *
 * Pagamentos confirmados → tratados pelo webhook (não esse cron).
 */
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isPastDueOverdue } from "@/lib/marketplace/subscription-status";
import { formatBundleExternalId } from "@/lib/marketplace/external-id";
import { createPixCharge } from "@/lib/abacatepay/client";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

export async function GET(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const now = new Date();
  const nowIso = now.toISOString();

  // 1) Dispara cobrança nova pra subscriptions com next_charge_at <= now
  const { data: dueForCharge } = await supabase
    .from("patient_subscriptions")
    .select(`
      id, patient_id, total_cents,
      patient:patients!inner(
        profile_id,
        profile:profiles!inner(name, cpf, phone, user_id)
      )
    `)
    .eq("status", "active")
    .lte("next_charge_at", nowIso);

  let chargesCreated = 0;
  const chargeErrors: { subscriptionId: string; reason: string }[] = [];

  for (const sub of dueForCharge ?? []) {
    try {
      // Idempotência: se já existe payment 'pending' pra essa subscription, pula
      const { count: pendingCount } = await supabase
        .from("payments")
        .select("id", { count: "exact", head: true })
        .eq("subscription_id", sub.id)
        .eq("status", "pending");
      if ((pendingCount ?? 0) > 0) continue;

      const patient = Array.isArray(sub.patient) ? sub.patient[0] : sub.patient;
      const profile = patient
        ? Array.isArray(patient.profile)
          ? patient.profile[0]
          : patient.profile
        : null;
      if (!profile?.name || !profile?.cpf || !profile?.phone) {
        chargeErrors.push({ subscriptionId: sub.id, reason: "incomplete_profile" });
        continue;
      }

      // Quantos pagamentos a subscription já teve? Define o periodN.
      const { count } = await supabase
        .from("payments")
        .select("id", { count: "exact", head: true })
        .eq("subscription_id", sub.id);
      const periodN = (count ?? 0) + 1;
      const externalId = formatBundleExternalId(sub.id, periodN);

      // Email do paciente: profiles não armazena email; buscar via auth admin.
      let email = "no-email@apex.local";
      if (profile.user_id) {
        const { data: userRes } = await supabase.auth.admin.getUserById(profile.user_id);
        if (userRes?.user?.email) email = userRes.user.email;
      }

      const charge = await createPixCharge({
        amount: (sub.total_cents ?? 0) / 100,
        description: `Renovação Apex — ciclo ${periodN}`,
        customer: {
          name: profile.name,
          taxId: profile.cpf,
          email,
          cellphone: profile.phone,
        },
        externalId,
      });

      await supabase.from("payments").insert({
        subscription_id: sub.id,
        abacatepay_id: charge.id,
        external_id: externalId,
        amount: sub.total_cents ?? 0,
        provider: "abacatepay",
        provider_payment_id: charge.id,
        provider_status: "pending",
        checkout_currency: "BRL",
        checkout_amount_cents: sub.total_cents ?? 0,
        status: "pending",
      });

      try {
        const { notifyRenewalReminder } = await import("@/lib/marketplace/notifications");
        await notifyRenewalReminder({
          patientPhone: profile.phone,
          patientName: profile.name,
          amountCents: sub.total_cents ?? 0,
          pixCopyPaste: charge.brCode,
        });
      } catch (err) {
        console.warn("[cron renewal] reminder failed (non-fatal)", err);
      }

      chargesCreated++;
    } catch (err) {
      chargeErrors.push({
        subscriptionId: sub.id,
        reason: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  // 2) Cancela subscriptions cujo period_end + 5d < now
  const { data: overdueCandidates } = await supabase
    .from("patient_subscriptions")
    .select("id, current_period_end")
    .eq("status", "active")
    .not("current_period_end", "is", null);

  let canceled = 0;
  for (const sub of overdueCandidates ?? []) {
    if (!sub.current_period_end) continue;
    if (!isPastDueOverdue(sub.current_period_end, now)) continue;

    await supabase
      .from("patient_subscriptions")
      .update({ status: "canceled" })
      .eq("id", sub.id);

    await supabase
      .from("specialist_assignments")
      .update({ ended_at: nowIso, end_reason: "cancellation" })
      .eq("subscription_id", sub.id)
      .is("ended_at", null);

    try {
      // Pega phone+nome do paciente da subscription
      const { data: subFull } = await supabase
        .from("patient_subscriptions")
        .select(`patient:patients!inner(profile:profiles!inner(name, phone))`)
        .eq("id", sub.id)
        .maybeSingle();
      const patient = subFull ? (Array.isArray(subFull.patient) ? subFull.patient[0] : subFull.patient) : null;
      const prof = patient ? (Array.isArray(patient.profile) ? patient.profile[0] : patient.profile) : null;
      if (prof?.phone && prof?.name) {
        const { notifyPastDueCanceled } = await import("@/lib/marketplace/notifications");
        await notifyPastDueCanceled({
          patientPhone: prof.phone,
          patientName: prof.name,
        });
      }
    } catch (err) {
      console.warn("[cron renewal] cancel notification failed (non-fatal)", err);
    }

    canceled++;
  }

  return NextResponse.json({ chargesCreated, canceled, chargeErrors });
}
