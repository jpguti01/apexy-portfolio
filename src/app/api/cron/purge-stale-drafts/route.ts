import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isAuthorizedCronRequest } from "@/lib/security/cron-auth";

/**
 * Purge stale shadow patient drafts (LGPD).
 *
 * - Profiles claim_status='unclaimed' criados há 180+ dias viram candidatos.
 * - Avisa o doctor (admin_alerts kind='draft_will_purge') 30d antes do delete.
 * - Após 210 dias sem claim, deleta o profile (cascade pra patients + filhos).
 *
 * Não tá no vercel.json (Hobby plan limita 2 crons). Pra rodar manualmente:
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *        https://apexy.app/api/cron/purge-stale-drafts
 *
 * Recomenda-se rodar 1x/mês.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const warnAt = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();
  const finalAt = new Date(Date.now() - 210 * 24 * 60 * 60 * 1000).toISOString();

  // Fase A: avisa rascunhos com 180-210d
  const { data: toWarn } = await admin
    .from("profiles")
    .select("id, name, created_by_doctor_id, created_at")
    .eq("claim_status", "unclaimed")
    .lt("created_at", warnAt)
    .gt("created_at", finalAt)
    .limit(50);

  for (const p of toWarn ?? []) {
    await admin.from("admin_alerts").insert({
      severity: "low",
      kind: "draft_will_purge",
      message: `Rascunho ${p.name} (criado em ${p.created_at}) será excluído em 30d se não for reivindicado.`,
      payload: {
        profile_id: p.id,
        doctor_id: p.created_by_doctor_id,
        created_at: p.created_at,
      },
    });
  }

  // Fase B: deleta os com 210+d
  const { data: toDelete } = await admin
    .from("profiles")
    .delete()
    .eq("claim_status", "unclaimed")
    .lt("created_at", finalAt)
    .select("id");

  return NextResponse.json({
    ok: true,
    warned: toWarn?.length ?? 0,
    deleted: toDelete?.length ?? 0,
  });
}
