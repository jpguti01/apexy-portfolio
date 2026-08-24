import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { deleteAllAccountStorage } from "./storage-cleanup";

/**
 * LGPD art. 18, VI — hard delete de profiles em soft delete há mais de N dias.
 *
 * Lógica extraída do route handler (`/api/cron/delete-accounts`) pra permitir
 * consolidação com `apex-briefing` cron sem fetch HTTP interno.
 *
 * Idempotente: se a remoção parcial falhou na execução anterior, próxima
 * execução tenta o que sobrou. CASCADE em FKs profile_id remove derivadas.
 */
export async function deleteSoftDeletedAccounts(
  supabase: SupabaseClient<Database>,
  cutoffDays = 30,
): Promise<{ candidates: number; deleted: number; failed: number; cutoff: string }> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - cutoffDays);

  const { data: candidates, error: fetchError } = await supabase
    .from("profiles")
    .select("id, user_id, deleted_at")
    .lt("deleted_at", cutoff.toISOString())
    .not("deleted_at", "is", null);

  if (fetchError) {
    console.error("[lgpd/delete-accounts] fetch error", fetchError);
    return { candidates: 0, deleted: 0, failed: 0, cutoff: cutoff.toISOString() };
  }

  const candidateList = (candidates ?? []) as Array<{
    id: string;
    user_id: string | null;
    deleted_at: string;
  }>;
  let deleted = 0;
  let failed = 0;

  for (const c of candidateList) {
    try {
      const [{ data: patient }, { data: doctor }] = await Promise.all([
        supabase.from("patients").select("id").eq("profile_id", c.id).maybeSingle(),
        supabase.from("doctors").select("id").eq("profile_id", c.id).maybeSingle(),
      ]);
      const storage = await deleteAllAccountStorage(supabase, {
        userId: c.user_id ?? c.id,
        patientId: patient?.id ?? null,
        doctorId: doctor?.id ?? null,
      });
      if (storage.errors.length > 0) {
        console.error("[lgpd/delete-accounts] storage cleanup failed", { id: c.id, errors: storage.errors });
        failed++;
        continue;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .delete()
        .eq("id", c.id);

      if (profileError) {
        console.error("[lgpd/delete-accounts] profile delete failed", { id: c.id, profileError });
        failed++;
        continue;
      }

      if (c.user_id) {
        const { error: authError } = await supabase.auth.admin.deleteUser(c.user_id);
        if (authError) {
          console.error("[lgpd/delete-accounts] auth delete failed", { user_id: c.user_id, authError });
          // profile já removido — log mas conta como sucesso parcial
        }
      }

      deleted++;
    } catch (err) {
      console.error("[lgpd/delete-accounts] unexpected error", { id: c.id, err });
      failed++;
    }
  }

  return {
    candidates: candidateList.length,
    deleted,
    failed,
    cutoff: cutoff.toISOString(),
  };
}
