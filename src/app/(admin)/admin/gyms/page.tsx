import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ResendInviteButton } from "./resend-button";

export default async function GymsListPage({
  searchParams,
}: {
  searchParams: Promise<{ invited?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: gyms } = await supabase
    .from("gyms")
    .select("id, name, city, state, status, slug, created_at, gym_owner_invites(sent_at, claimed_at, expires_at, owner_phone, owner_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  type Row = {
    id: string;
    name: string;
    city: string | null;
    state: string | null;
    status: string;
    slug: string;
    created_at: string;
    gym_owner_invites: Array<{
      sent_at: string | null;
      claimed_at: string | null;
      expires_at: string;
      owner_phone: string;
      owner_name: string;
    }>;
  };
  const rows = (gyms ?? []) as Row[];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold">Academias</h1>
          <p className="text-[var(--color-muted)] text-sm mt-1">{rows.length} academias</p>
        </div>
        <Link
          href="/admin/gyms/novo"
          className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-medium text-sm"
        >
          + Nova academia
        </Link>
      </div>

      {params.invited && (
        <div className="mb-6 p-3 rounded-lg bg-green-500/10 text-green-300 text-sm">
          Academia <strong>{params.invited}</strong> criada e convite enviado.
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] p-12 text-center text-[var(--color-muted)]">
          Nenhuma academia ainda. Cria a primeira.
        </div>
      ) : (
        <div className="border border-[var(--color-border)] rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-bg2)]">
              <tr>
                <th className="text-left p-3">Academia</th>
                <th className="text-left p-3">Cidade</th>
                <th className="text-left p-3">Dono</th>
                <th className="text-left p-3">Status convite</th>
                <th className="text-left p-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const latest = r.gym_owner_invites[r.gym_owner_invites.length - 1];
                const claimed = !!latest?.claimed_at;
                const expired = latest && !claimed && new Date(latest.expires_at) < new Date();
                const statusLabel = claimed
                  ? `Ativo (claim em ${new Date(latest.claimed_at!).toLocaleDateString("pt-BR")})`
                  : expired
                    ? "Expirado"
                    : latest
                      ? "Pendente"
                      : "Sem convite";
                return (
                  <tr key={r.id} className="border-t border-[var(--color-border)]">
                    <td className="p-3">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-[var(--color-muted)]">/{r.slug}</div>
                    </td>
                    <td className="p-3">
                      {r.city}/{r.state}
                    </td>
                    <td className="p-3">
                      {latest ? (
                        <>
                          <div>{latest.owner_name}</div>
                          <div className="text-xs text-[var(--color-muted)]">{latest.owner_phone}</div>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="p-3">{statusLabel}</td>
                    <td className="p-3">
                      {!claimed && latest && <ResendInviteButton gymId={r.id} />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
