import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { calculateSplit, type EarningSourceType } from "./split-calculation";

type AdminClient = SupabaseClient<Database>;

export interface RecordEarningArgs {
  doctorId: string;
  patientId: string;
  sourceType: EarningSourceType;
  sourcePaymentId: string;
  sourceAssignmentId?: string;
  grossAmountCents: number;
  specialistAmountCents?: number;
  apexAmountCents?: number;
}

export interface RecordEarningResult {
  ok: boolean;
  earningId?: string;
  alreadyRecorded?: boolean;
  error?: string;
}

/**
 * Inserts an earning row for a confirmed payment.
 *
 * Idempotency is enforced in the database. Current subscription flows should
 * include sourceAssignmentId, so Master Duo can record two earnings for the
 * same payment: one per specialist assignment.
 */
export async function recordEarning(
  supabase: AdminClient,
  args: RecordEarningArgs,
): Promise<RecordEarningResult> {
  const hasExplicitSplit = args.specialistAmountCents != null && args.apexAmountCents != null;
  const split = hasExplicitSplit
    ? {
        specialistCents: args.specialistAmountCents!,
        apexCents: args.apexAmountCents!,
      }
    : calculateSplit(args.sourceType, args.grossAmountCents);

  if (split.specialistCents + split.apexCents !== args.grossAmountCents) {
    return { ok: false, error: "split_total_mismatch" };
  }

  const { data, error } = await supabase
    .from("specialist_earnings")
    .insert({
      doctor_id: args.doctorId,
      patient_id: args.patientId,
      source_type: args.sourceType,
      source_payment_id: args.sourcePaymentId,
      source_assignment_id: args.sourceAssignmentId ?? null,
      gross_amount_cents: args.grossAmountCents,
      apex_amount_cents: split.apexCents,
      specialist_amount_cents: split.specialistCents,
      reserve_amount_cents: 0,
    })
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { ok: true, alreadyRecorded: true };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true, earningId: data?.id };
}
