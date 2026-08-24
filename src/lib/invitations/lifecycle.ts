import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const INVITATION_TTL_DAYS = 30;

export type InvitationRow = {
  consumed_at: string | null;
  superseded_at: string | null;
  expires_at: string;
};

export type InvitationState = "active" | "consumed" | "superseded" | "expired";

export function computeInvitationExpiry(): Date {
  return new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
}

export function classifyInvitationState(inv: InvitationRow): InvitationState {
  if (inv.consumed_at) return "consumed";
  if (inv.superseded_at) return "superseded";
  if (new Date(inv.expires_at).getTime() <= Date.now()) return "expired";
  return "active";
}

/**
 * Marca o convite ativo atual (se houver) como `superseded`. Não cria o novo
 * — o caller faz o INSERT logo depois (idealmente em transação).
 *
 * Use admin client (service_role): a UNIQUE INDEX patient_invitations_active_per_patient
 * protege contra duplicatas mas não previne o doctor de chamar concorrente.
 */
export async function supersedeActiveInvitation(
  supabaseAdmin: SupabaseClient<Database>,
  patientId: string,
): Promise<void> {
  await supabaseAdmin
    .from("patient_invitations")
    .update({ superseded_at: new Date().toISOString() })
    .eq("patient_id", patientId)
    .is("consumed_at", null)
    .is("superseded_at", null);
}
