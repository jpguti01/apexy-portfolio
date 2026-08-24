import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { generateInviteToken } from "@/lib/invitations/token";
import { sendText } from "@/lib/whatsapp/evolution";

export function buildInviteUrl(baseUrl: string, token: string): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return `${trimmed}/claim/${token}`;
}

export interface InviteMessageParams {
  memberName: string;
  gymName: string;
  claimUrl: string;
}

export function buildInviteMessage(params: InviteMessageParams): string {
  const first = params.memberName.split(" ")[0];
  return [
    `Oi ${first}!`,
    "",
    `A *${params.gymName}* te deu acesso grátis ao Apex —`,
    `app de treino, nutrição e acompanhamento.`,
    "",
    `Seu treino e plano alimentar já tão prontos.`,
    `Abre aqui: ${params.claimUrl}`,
  ].join("\n");
}

export interface DispatchInviteParams {
  supabase: SupabaseClient<Database>;
  gymMemberId: string;
  memberName: string;
  memberPhone: string | null;
  gymName: string;
  baseUrl: string;
}

export async function dispatchWhatsAppInvite(
  params: DispatchInviteParams
): Promise<{ tokenRaw: string }> {
  if (!params.memberPhone) {
    throw new Error("dispatchWhatsAppInvite: memberPhone is required");
  }

  const { raw, hash } = generateInviteToken();

  const { error: insErr } = await params.supabase
    .from("gym_member_invites")
    .insert({
      gym_member_id: params.gymMemberId,
      token_hash: hash,
      channel: "whatsapp",
      sent_at: new Date().toISOString(),
    });
  if (insErr) throw new Error(`invite insert: ${insErr.message}`);

  const claimUrl = buildInviteUrl(params.baseUrl, raw);
  const message = buildInviteMessage({
    memberName: params.memberName,
    gymName: params.gymName,
    claimUrl,
  });

  await sendText({ phone: params.memberPhone, message });
  return { tokenRaw: raw };
}
