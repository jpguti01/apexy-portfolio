import Link from "next/link";
import { ArrowLeft, Trophy } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { CustomMissionForm } from "./_components/form";

export default async function AdminMissionsPage() {
  await requirePortal("admin");
  const admin = createAdminClient();

  // Lista campaigns ativas pra dropdown opcional do form
  const nowIso = new Date().toISOString();
  const { data: activeCampaigns } = await admin
    .from("doctor_rewards_campaigns")
    .select("id, name, ends_at")
    .eq("active", true)
    .lte("starts_at", nowIso)
    .gt("ends_at", nowIso)
    .order("starts_at", { ascending: false });

  // Lista missões custom recentes
  const { data: recentMissions } = await admin
    .from("doctor_missions")
    .select("id, mission_kind, target_count, reward_points, custom_title, custom_description, expires_at, campaign_id, status, created_at")
    .eq("is_custom", true)
    .order("created_at", { ascending: false })
    .limit(20);

  // Group por created_at (mesma criação = batch)
  const grouped = new Map<string, typeof recentMissions>();
  for (const m of recentMissions ?? []) {
    const key = `${m.created_at}-${m.custom_title}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(m);
  }

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/rewards" className="text-text-muted hover:text-text-primary">
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Missões customizadas</h1>
          <p className="text-sm text-text-muted">
            Crie missões temáticas pra acompanhar campanhas ou ações sazonais. Insertadas em batch
            pra todos doctors enrolled (cap 500/run).
          </p>
        </div>
      </div>

      <CustomMissionForm activeCampaigns={(activeCampaigns ?? []) as { id: string; name: string; ends_at: string }[]} />

      <div className="bg-surface border border-[var(--color-border)] rounded-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--color-border)]">
          <p className="text-sm font-semibold text-text-primary">Missões custom recentes</p>
          <p className="text-xs text-text-muted mt-0.5">
            Últimos 20 batches criados. Status agregado por título + timestamp.
          </p>
        </div>

        {grouped.size === 0 ? (
          <div className="px-5 py-10 text-center">
            <Trophy size={28} className="text-text-muted/40 mx-auto mb-2" />
            <p className="text-sm text-text-primary mb-1">Nenhuma missão custom ainda</p>
            <p className="text-xs text-text-muted max-w-xs mx-auto">
              Crie a primeira pra rodar campanhas temáticas com pontuação extra.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-hairline)]">
            {Array.from(grouped.entries()).map(([key, batch]) => {
              const first = batch![0];
              const total = batch!.length;
              const completed = batch!.filter((m) => m.status === "completed").length;
              const expired = batch!.filter((m) => m.status === "expired").length;
              const expiresAt = first.expires_at ? new Date(first.expires_at as string) : null;
              const isExpired = expiresAt && expiresAt.getTime() < Date.now();
              return (
                <div key={key} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {first.custom_title ?? first.mission_kind}
                      </p>
                      {first.custom_description && (
                        <p className="text-[11px] text-text-muted leading-relaxed mt-0.5 truncate">
                          {first.custom_description}
                        </p>
                      )}
                    </div>
                    <span
                      className="text-[10px] uppercase tracking-widest font-semibold rounded-full px-2 py-0.5 whitespace-nowrap"
                      style={{
                        background: isExpired ? "rgb(100 116 139 / 0.15)" : "rgb(212 245 106 / 0.15)",
                        color: isExpired ? "rgb(100 116 139)" : "rgb(212 245 106)",
                      }}
                    >
                      {isExpired ? "Encerrada" : "Ativa"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-text-muted">
                    <span>{total} doctors</span>
                    <span>·</span>
                    <span>{completed} concluíram</span>
                    {expired > 0 && <><span>·</span><span>{expired} expiraram</span></>}
                    <span>·</span>
                    <span>{first.target_count} {first.mission_kind} = +{first.reward_points} pts</span>
                    {expiresAt && (
                      <>
                        <span className="ml-auto">
                          {isExpired ? "expirou" : "expira"} em{" "}
                          {expiresAt.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
