import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { deletePublicIdentityAssets } from "@/lib/lgpd/storage-cleanup";

/**
 * LGPD art. 18, VI — direito à exclusão.
 *
 * Fluxo:
 * 1. Client manda { confirmation: "EXCLUIR" } pra evitar acidente.
 * 2. profiles.deleted_at = now() (soft delete; conta inacessível imediatamente).
 * 3. PII anonimizada: name/phone → null, cpf → null (libera UNIQUE pra reuso).
 * 4. Sessão atual revogada via auth admin.
 * 5. Cron `delete-accounts` (a criar) faz hard delete >30 dias depois.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: { confirmation?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  if (body.confirmation !== "EXCLUIR") {
    return NextResponse.json(
      { error: "Confirmação inválida — digite EXCLUIR exatamente." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  // 1. Soft delete + anonimização imediata da PII no profile
  const { error: profileError } = await admin
    .from("profiles")
    .update({
      deleted_at: new Date().toISOString(),
      name: "Usuário excluído",
      phone: null,
      cpf: null, // libera UNIQUE pra esse CPF poder cadastrar de novo no futuro
      avatar_url: null,
      bio: null,
    })
    .eq("user_id", user.id);

  if (profileError) {
    console.error("[me/delete] profile soft delete failed", profileError);
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  const publicAssets = await deletePublicIdentityAssets(admin, user.id);
  if (publicAssets.errors.length > 0) {
    console.error("[me/delete] public storage cleanup incomplete", publicAssets.errors);
  }

  // 2. Anonimiza email no auth.users (impede leak via joins admin) E
  //    bane o usuário por 720h (30 dias) — bloqueia login efetivo.
  //    Sem essa etapa, o auth user com senha original conseguiria logar
  //    novamente e a RLS de profiles_select_own retornaria 0 rows
  //    (porque deleted_at != null), mas a sessão criada já é mau cheiro.
  //    Banir é a defesa mais limpa.
  try {
    await admin.auth.admin.updateUserById(user.id, {
      email: `deleted+${user.id}@apex.local`,
      ban_duration: "720h",
      // ban_duration é suportado pelo gotrue mas não tipado pelo client
    } as Parameters<typeof admin.auth.admin.updateUserById>[1] & { ban_duration: string });
  } catch (err) {
    console.error("[me/delete] auth anonymize/ban failed", err);
    // Não falha o request — soft delete já é o caminho legal LGPD;
    // ban é defesa extra. Audit log captura a falha.
  }

  // 3. Revoga todas as sessões do usuário (defense in depth)
  try {
    await admin.auth.admin.signOut(user.id, "global");
  } catch (err) {
    console.error("[me/delete] revoke sessions failed", err);
  }

  return NextResponse.json({
    ok: true,
    message:
      "Sua conta foi marcada para exclusão. Os dados serão removidos permanentemente em 30 dias. " +
      "Se mudar de ideia nesse período, contate privacidade@apexy.app.",
  });
}
