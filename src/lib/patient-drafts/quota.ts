import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export const DRAFT_DAILY_QUOTA_DEFAULT = 30;

export type QuotaResult = {
  allowed: boolean;
  used: number;
  limit: number;
};

function getLimit(): number {
  const fromEnv = process.env.DRAFT_DAILY_QUOTA;
  if (fromEnv) {
    const n = parseInt(fromEnv, 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return DRAFT_DAILY_QUOTA_DEFAULT;
}

/**
 * Verifica se o doctor pode criar mais um rascunho hoje.
 * Usa a RPC `count_doctor_drafts_today` que conta profiles unclaimed
 * criados pelo doctor nas últimas 24h. Limite via `DRAFT_DAILY_QUOTA`
 * env var (default 30).
 */
export async function checkDraftQuota(
  supabaseAdmin: SupabaseClient<Database>,
  doctorId: string,
): Promise<QuotaResult> {
  const { data, error } = await supabaseAdmin.rpc("count_doctor_drafts_today", {
    p_doctor_id: doctorId,
  });
  if (error) throw new Error(`quota check failed: ${error.message}`);

  const used = typeof data === "number" ? data : 0;
  const limit = getLimit();
  return { allowed: used < limit, used, limit };
}
