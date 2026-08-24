import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CpfConflictResult =
  | { kind: "none" }
  | { kind: "already_active" }
  | { kind: "drafted_by_other" }
  | { kind: "already_yours"; profileId: string };

/**
 * Verifica se o CPF colide com algum profile.
 *  - none              → nenhum match, segue criação
 *  - already_active    → CPF tem conta claimed → bloqueia (caso 1)
 *  - drafted_by_other  → CPF é rascunho de outro doctor → bloqueia (caso 2)
 *                          (também cobre orphan: unclaimed sem created_by_doctor_id)
 *  - already_yours     → CPF é rascunho do mesmo doctor → frontend abre ficha (caso 3)
 *
 * `cpfDigits` deve estar normalizado (só dígitos).
 * `currentDoctorId` é o `doctors.id` (não o profile.id).
 */
export async function checkCpfConflict(
  supabase: SupabaseClient<Database>,
  cpfDigits: string,
  currentDoctorId: string,
): Promise<CpfConflictResult> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, user_id, created_by_doctor_id")
    .eq("cpf", cpfDigits)
    .maybeSingle();

  if (error) {
    throw new Error(`checkCpfConflict failed: ${error.message}`);
  }

  if (!data) return { kind: "none" };
  if (data.user_id !== null) return { kind: "already_active" };
  if (data.created_by_doctor_id !== currentDoctorId) {
    return { kind: "drafted_by_other" };
  }
  return { kind: "already_yours", profileId: data.id };
}
