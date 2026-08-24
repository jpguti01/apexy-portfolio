import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  selectProSpecialist,
  type DoctorCandidate,
  type PatientForMatching,
} from "./auto-match-pro";
import { recordEarning } from "@/lib/earnings/record-earning";

type AdminClient = SupabaseClient<Database>;

const PRICE_PRO_CENTS = 149_00;

export interface MatchResult {
  status: "matched" | "waitlisted" | "error";
  doctor_id?: string;
  reason?: "no_specialists_available" | "at_capacity";
  error?: string;
}

// Split em cents — Pro patient: 1 especialista (R$110) / Apexy (R$39) sobre R$149.
export const SPLIT_PRO_SPECIALIST_CENTS = 110_00;
export const SPLIT_PRO_APEX_CENTS = 39_00;

/**
 * Server-side helper: roda auto-match pro patient Pro, cria assignment + atualiza
 * patients.assigned_doctor_id, ou registra waitlist se não houver especialista.
 *
 * Idempotência: caller deve evitar chamar duas vezes pra mesmo paciente. Não tem
 * lock interno — race conditions raras no webhook são aceitáveis (paciente vira
 * 2 assignments, admin resolve manual).
 */
export async function runProMatching(
  supabase: AdminClient,
  patientId: string,
  paymentId?: string,
): Promise<MatchResult> {
  const { data: patient } = await supabase
    .from("patients")
    .select("id, nutrition_goal")
    .eq("id", patientId)
    .single();
  if (!patient) return { status: "error", error: "patient_not_found" };

  const { data: doctors, error: docsError } = await supabase
    .from("doctors")
    .select("id, specialty, accepting_pro_patients, max_pro_patients")
    .eq("accepting_pro_patients", true);

  if (docsError) return { status: "error", error: docsError.message };

  // Conta active assignments por doctor (paralelo)
  const candidates: DoctorCandidate[] = [];
  for (const d of doctors ?? []) {
    const { count } = await supabase
      .from("specialist_assignments")
      .select("*", { count: "exact", head: true })
      .eq("doctor_id", d.id)
      .eq("tier", "pro")
      .is("ended_at", null);

    candidates.push({
      id: d.id,
      specialty: d.specialty ?? "general",
      accepting_pro_patients: d.accepting_pro_patients ?? false,
      active_pro_count: count ?? 0,
      max_pro_patients: d.max_pro_patients ?? 30,
    });
  }

  const patientForMatch: PatientForMatching = {
    id: patient.id,
    nutrition_goal: patient.nutrition_goal,
  };
  const chosen = selectProSpecialist(patientForMatch, candidates);

  if (!chosen) {
    const reason: "no_specialists_available" | "at_capacity" =
      candidates.length === 0 ? "no_specialists_available" : "at_capacity";

    await supabase.from("assignment_waitlist").insert({
      patient_id: patientId,
      tier: "pro",
      payment_id: paymentId ?? null,
      reason,
    });

    await supabase.from("admin_alerts").insert({
      kind: "matching_failed",
      severity: "warning",
      message: `Pro patient ${patientId} sem especialista disponível (${reason}). Ação manual via /admin necessária.`,
      payload: { patient_id: patientId, tier: "pro", reason } as never,
    });

    return { status: "waitlisted", reason };
  }

  const { data: assignmentRow, error: assignError } = await supabase
    .from("specialist_assignments")
    .insert({
      patient_id: patientId,
      doctor_id: chosen.id,
      tier: "pro",
      monthly_specialist_amount_cents: SPLIT_PRO_SPECIALIST_CENTS,
      monthly_apex_amount_cents: SPLIT_PRO_APEX_CENTS,
    })
    .select("id")
    .single();

  if (assignError) {
    return { status: "error", error: assignError.message };
  }

  await supabase
    .from("patients")
    .update({ assigned_doctor_id: chosen.id })
    .eq("id", patientId);

  // Registra earning (best-effort — webhook idempotente via UNIQUE on payment_id)
  if (paymentId) {
    await recordEarning(supabase, {
      doctorId: chosen.id,
      patientId,
      sourceType: "subscription_pro",
      sourcePaymentId: paymentId,
      sourceAssignmentId: assignmentRow?.id,
      grossAmountCents: PRICE_PRO_CENTS,
      specialistAmountCents: SPLIT_PRO_SPECIALIST_CENTS,
      apexAmountCents: SPLIT_PRO_APEX_CENTS,
    }).catch((err) => {
      console.warn("[run-pro-matching] recordEarning failed", err);
    });
  }

  // Notifica especialista (best-effort — não bloqueia matching se falhar)
  await notifySpecialistOfNewPatient(supabase, {
    doctorId: chosen.id,
    patientId,
    type: "new_pro_patient",
  }).catch((err) => {
    console.warn("[run-pro-matching] notification failed", err);
  });

  return { status: "matched", doctor_id: chosen.id };
}

/**
 * Insere notification in-app pro especialista quando paciente novo é atribuído.
 * Resolve profile_ids: doctor.profile_id (recipient) e patient.profile_id (actor).
 */
export async function notifySpecialistOfNewPatient(
  supabase: AdminClient,
  args: {
    doctorId: string;
    patientId: string;
    type: "new_pro_patient" | "new_master_patient";
  },
): Promise<void> {
  const [{ data: doctor }, { data: patient }] = await Promise.all([
    supabase.from("doctors").select("profile_id").eq("id", args.doctorId).maybeSingle(),
    supabase.from("patients").select("profile_id").eq("id", args.patientId).maybeSingle(),
  ]);

  if (!doctor?.profile_id || !patient?.profile_id) return;
  if (doctor.profile_id === patient.profile_id) return; // self-check

  await supabase.from("notifications").insert({
    recipient_id: doctor.profile_id,
    actor_id: patient.profile_id,
    type: args.type,
    target_type: "patient",
    target_id: args.patientId,
  });
}
