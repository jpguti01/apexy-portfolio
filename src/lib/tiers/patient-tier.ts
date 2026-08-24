import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type PatientBundleStatus = "free" | "ativo";

export async function getPatientBundleStatus(
  supabase: SupabaseClient<Database>,
  patientId: string,
): Promise<PatientBundleStatus> {
  const { count } = await supabase
    .from("specialist_assignments")
    .select("id", { count: "exact", head: true })
    .eq("patient_id", patientId)
    .is("ended_at", null);
  return (count ?? 0) > 0 ? "ativo" : "free";
}
