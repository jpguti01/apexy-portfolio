import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { generateInviteToken } from "@/lib/invitations/token";
import { sendText } from "@/lib/whatsapp/evolution";

export interface OwnerInviteMessageParams {
  ownerName: string;
  gymName: string;
  claimUrl: string;
}

export function buildOwnerInviteMessage(params: OwnerInviteMessageParams): string {
  const first = params.ownerName.split(" ")[0];
  return [
    `Oi ${first}!`,
    "",
    `Aqui é o João da Apexy — sua academia *${params.gymName}* tá pronta no sistema.`,
    "",
    `Define sua senha aqui e já vê o painel:`,
    params.claimUrl,
    "",
    `Link válido por 7 dias.`,
  ].join("\n");
}

export function buildOwnerClaimUrl(baseUrl: string, token: string): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return `${trimmed}/gym/claim/${token}`;
}

export interface DispatchOwnerInviteParams {
  supabase: SupabaseClient<Database>;
  gymId: string;
  gymName: string;
  ownerName: string;
  ownerPhone: string;
  adminProfileId: string;
  baseUrl: string;
  expiresInDays?: number;
}

const DEFAULT_EXPIRY_DAYS = 7;

export async function dispatchOwnerInvite(
  params: DispatchOwnerInviteParams,
): Promise<{ tokenRaw: string }> {
  const { raw, hash } = generateInviteToken();
  const expires = new Date(
    Date.now() + (params.expiresInDays ?? DEFAULT_EXPIRY_DAYS) * 86400_000,
  );

  const { error: insErr } = await params.supabase
    .from("gym_owner_invites")
    .insert({
      gym_id: params.gymId,
      token_hash: hash,
      owner_phone: params.ownerPhone,
      owner_name: params.ownerName,
      sent_at: new Date().toISOString(),
      expires_at: expires.toISOString(),
      created_by_admin: params.adminProfileId,
    });
  if (insErr) throw new Error(`owner invite insert: ${insErr.message}`);

  const claimUrl = buildOwnerClaimUrl(params.baseUrl, raw);
  const message = buildOwnerInviteMessage({
    ownerName: params.ownerName,
    gymName: params.gymName,
    claimUrl,
  });

  await sendText({ phone: params.ownerPhone, message });
  return { tokenRaw: raw };
}
