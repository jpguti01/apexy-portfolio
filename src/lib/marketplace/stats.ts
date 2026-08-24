import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export interface DoctorPublicStats {
  /** Total de pacientes únicos com pelo menos 1 appointment confirmado. Null se < threshold. */
  total_patients_attended: number | null;
}

const PATIENT_COUNT_THRESHOLD = 10;

export async function getDoctorPublicStats(
  sb: SupabaseClient<Database>,
  doctorId: string,
): Promise<DoctorPublicStats> {
  const { data, error } = await sb
    .from("appointments")
    .select("patient_id")
    .eq("doctor_id", doctorId)
    .eq("status", "confirmed");
  if (error) {
    return { total_patients_attended: null };
  }
  const unique = new Set((data ?? []).map((r) => r.patient_id));
  const count = unique.size;
  return {
    total_patients_attended: count >= PATIENT_COUNT_THRESHOLD ? count : null,
  };
}
