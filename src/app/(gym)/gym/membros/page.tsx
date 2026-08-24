import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { resolveActiveGymForProfile } from "@/lib/gym/context";

export default async function MembrosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) return null;

  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context) return null;

  const { data: members } = await supabase
    .from("gym_members")
    .select("id, status, joined_at, last_seen_at, patients!inner(id, profiles!inner(name, phone))")
    .eq("gym_id", context.gym.id)
    .order("joined_at", { ascending: false })
    .limit(200);

  type MemberRow = {
    id: string;
    status: string;
    joined_at: string | null;
    last_seen_at: string | null;
    patients: { profiles: { name: string; phone: string | null } };
  };
  const rows = (members ?? []) as unknown as MemberRow[];

  return (
    <div className="p-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold">Membros</h1>
          <p className="text-[var(--color-muted)] text-sm mt-1">
            {rows.length} {rows.length === 1 ? "membro" : "membros"}
          </p>
        </div>
        <Link
          href="/gym/membros/csv-import"
          className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] font-medium text-sm"
        >
          Importar CSV
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] p-12 text-center text-[var(--color-muted)]">
          Nenhum membro ainda. Importe um CSV pra começar.
        </div>
      ) : (
        <div className="border border-[var(--color-border)] rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-bg2)]">
              <tr>
                <th className="text-left p-3">Nome</th>
                <th className="text-left p-3">Telefone</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Última atividade</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[var(--color-border)]">
                  <td className="p-3">{r.patients.profiles.name}</td>
                  <td className="p-3">{r.patients.profiles.phone ?? "—"}</td>
                  <td className="p-3">{r.status}</td>
                  <td className="p-3">
                    {r.last_seen_at
                      ? new Date(r.last_seen_at).toLocaleDateString("pt-BR")
                      : "Nunca abriu"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
