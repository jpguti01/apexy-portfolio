import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { computeNextPeriod } from "./subscription-status";

type ProcessBundleResult =
  | { ok: true }
  | { ok: false; reason: string };

/**
 * Ativa uma bundle subscription após o webhook AbacatePay confirmar o PIX.
 * - Atualiza payments com period_start/period_end (status já foi 'paid' antes)
 * - Atualiza patient_subscriptions pra active + define ciclo
 * - Cria specialist_earnings (1 por especialista da subscription)
 *
 * NÃO sobrescreve `specialist_assignments.started_at` — esse campo é setado
 * uma única vez no checkout (default DB) e representa o início canônico da
 * relação especialista↔paciente. Ativações subsequentes (renovações)
 * apenas criam earnings novos, sem mexer no started_at.
 */
export async function processBundlePayment(
  supabase: SupabaseClient<Database>,
  subscriptionId: string,
  paymentId: string,
): Promise<ProcessBundleResult> {
  const period = computeNextPeriod(new Date());

  // 1) Atualiza payment com período (status já é 'paid' depois do atomic update)
  const { error: payErr } = await supabase
    .from("payments")
    .update({
      period_start: period.startDate,
      period_end: period.endDate,
    })
    .eq("id", paymentId);
  if (payErr) return { ok: false, reason: `payment_period_update_failed: ${payErr.message}` };

  // 2) Atualiza subscription
  const { error: subErr } = await supabase
    .from("patient_subscriptions")
    .update({
      status: "active",
      current_period_start: period.startDate,
      current_period_end: period.endDate,
      next_charge_at: period.nextChargeAt.toISOString(),
    })
    .eq("id", subscriptionId);
  if (subErr) return { ok: false, reason: `subscription_update_failed: ${subErr.message}` };

  // 3) Cria earnings (started_at já foi setado no checkout via default DB)
  const { data: assignments } = await supabase
    .from("specialist_assignments")
    .select("id, doctor_id, patient_id, monthly_specialist_amount_cents, monthly_apex_amount_cents")
    .eq("subscription_id", subscriptionId);

  if (assignments) {
    for (const a of assignments) {
      const grossCents = a.monthly_specialist_amount_cents + a.monthly_apex_amount_cents;

      await supabase.from("specialist_earnings").insert({
        doctor_id: a.doctor_id,
        patient_id: a.patient_id,
        source_type: "subscription_bundle",
        source_assignment_id: a.id,
        source_payment_id: paymentId,
        gross_amount_cents: grossCents,
        specialist_amount_cents: a.monthly_specialist_amount_cents,
        apex_amount_cents: a.monthly_apex_amount_cents,
      });
    }
  }

  // Notifications (fire-and-forget, não bloqueia ativação)
  try {
    // Pega subscription pra ter patient_id
    const { data: subRow } = await supabase
      .from("patient_subscriptions")
      .select("patient_id")
      .eq("id", subscriptionId)
      .maybeSingle();

    if (subRow?.patient_id) {
      const { data: patientRow } = await supabase
        .from("patients")
        .select("profile:profiles!inner(name, phone)")
        .eq("id", subRow.patient_id)
        .maybeSingle();
      const patientProfile = patientRow ? (Array.isArray(patientRow.profile) ? patientRow.profile[0] : patientRow.profile) : null;

      const doctorPhones: { phone: string }[] = [];
      if (assignments) {
        for (const a of assignments) {
          const { data: dRow } = await supabase
            .from("doctors")
            .select("profile:profiles!inner(phone)")
            .eq("id", a.doctor_id)
            .maybeSingle();
          const dp = dRow ? (Array.isArray(dRow.profile) ? dRow.profile[0] : dRow.profile) : null;
          if (dp?.phone) doctorPhones.push({ phone: dp.phone });
        }
      }

      if (patientProfile?.phone && patientProfile?.name) {
        const { notifyBundleActivated } = await import("./notifications");
        await notifyBundleActivated({
          patientPhone: patientProfile.phone,
          patientName: patientProfile.name,
          doctors: doctorPhones,
          endDate: period.endDate,
          totalCents: assignments
            ? assignments.reduce((acc, a) => acc + a.monthly_specialist_amount_cents + a.monthly_apex_amount_cents, 0)
            : 0,
        });
      }
    }
  } catch (err) {
    console.warn("[bundle] notification dispatch failed (non-fatal)", err);
  }

  return { ok: true };
}
