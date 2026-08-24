import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * IDs derivados de profiles.is_demo=true. Usado pra excluir contas/dados
 * fictícios das agregações + listagens admin (CRM, financeiro, saúde,
 * feedbacks, reviews, alerts).
 *
 * Demo são profiles dedicados a apresentações de venda — Marina (nutri)
 * + Lucas (personal) + 12 pacientes ficcionais. Marketplace OFF, e
 * agora também invisíveis pro admin.
 */
export type DemoIds = {
  profileIds: string[];
  doctorIds: string[];
  patientIds: string[];
};

const EMPTY: DemoIds = { profileIds: [], doctorIds: [], patientIds: [] };

/**
 * Lê todos os profiles is_demo=true e expande pros doctor_id + patient_id
 * derivados. Retorna arrays vazios se não houver demo (caso prod sem seed).
 *
 * Não cacheado por request — chame uma vez por handler. Custo baixo
 * (3 queries simples, ~14 rows hoje).
 */
export async function getDemoIds(
  supabase: SupabaseClient<Database>
): Promise<DemoIds> {
  const { data: demoProfiles } = await supabase
    .from("profiles")
    .select("id")
    .eq("is_demo", true);

  const profileIds = (demoProfiles ?? []).map((p) => p.id);
  if (profileIds.length === 0) return EMPTY;

  const [{ data: docs }, { data: pats }] = await Promise.all([
    supabase.from("doctors").select("id").in("profile_id", profileIds),
    supabase.from("patients").select("id").in("profile_id", profileIds),
  ]);

  return {
    profileIds,
    doctorIds: (docs ?? []).map((d) => d.id),
    patientIds: (pats ?? []).map((p) => p.id),
  };
}

/**
 * Helper PostgREST: gera string `(uuid1,uuid2,...)` pra `.not('col', 'in', ...)`.
 * Retorna null se array vazio (caller deve skipar o filtro).
 */
export function pgInList(ids: string[]): string | null {
  if (ids.length === 0) return null;
  return `(${ids.join(",")})`;
}
