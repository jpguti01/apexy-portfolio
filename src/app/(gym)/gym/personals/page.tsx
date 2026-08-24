import { ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { requireUser } from "@/lib/auth/require";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { createClient } from "@/lib/supabase/server";
import { addGymStaff, removeGymStaff } from "../actions";

type StaffRow = {
  id: string;
  staff_role: string;
  can_view_all_members: boolean;
  joined_at: string;
  profile_id: string;
  profiles: {
    id: string;
    name: string;
    phone: string | null;
    avatar_url: string | null;
    claim_status: string;
    user_id: string | null;
  } | null;
};

const ROLE_LABEL: Record<string, string> = {
  owner: "Dono",
  manager: "Gestor",
  trainer: "Personal",
};

export default async function PersonalsPage() {
  const { profile } = await requireUser();
  const supabase = await createClient();
  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context) return null;

  const { data } = await supabase
    .from("gym_staff")
    .select("id, profile_id, staff_role, can_view_all_members, joined_at, profiles!gym_staff_profile_id_fkey(id, name, phone, avatar_url, claim_status, user_id)")
    .eq("gym_id", context.gym.id)
    .order("joined_at", { ascending: true });

  const staff = ((data ?? []) as unknown as StaffRow[]).sort((a, b) => {
    const rank = (role: string) => (role === "owner" ? 0 : role === "manager" ? 1 : 2);
    return rank(a.staff_role) - rank(b.staff_role);
  });

  const activeCount = staff.filter((s) => s.profiles?.user_id).length;
  const pendingCount = staff.length - activeCount;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-8 lg:p-12">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
          Equipe e permissoes
        </p>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Personals</h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
              Cadastre treinadores, defina quem pode ver toda a base de membros e acompanhe quem ja ativou a conta.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <Kpi label="Equipe" value={String(staff.length)} />
            <Kpi label="Ativos" value={String(activeCount)} />
            <Kpi label="Pendentes" value={String(pendingCount)} />
          </div>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)]">
          <div className="flex items-center gap-3 border-b border-[var(--color-border)] p-5">
            <Users className="h-5 w-5 text-[var(--color-primary)]" />
            <div>
              <h2 className="font-semibold">Equipe da unidade</h2>
              <p className="text-xs text-[var(--color-muted)]">Roles aplicam escopo de acesso no portal da academia.</p>
            </div>
          </div>

          {staff.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--color-muted)]">
              Nenhum profissional vinculado ainda.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {staff.map((row) => {
                const person = row.profiles;
                const isOwner = row.staff_role === "owner" || row.profile_id === context.gym.owner_profile_id;
                return (
                  <div key={row.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--color-bg)] text-sm font-semibold">
                        {person?.avatar_url ? (

                          <img src={person.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                        ) : (
                          (person?.name ?? "?").slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="truncate">{person?.name ?? "Profissional"}</strong>
                          <span className="rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[11px] text-[var(--color-muted)]">
                            {ROLE_LABEL[row.staff_role] ?? row.staff_role}
                          </span>
                          {!person?.user_id && (
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300">
                              aguardando ativacao
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          {person?.phone ?? "sem telefone"} · entrou em {new Date(row.joined_at).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {row.can_view_all_members && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2.5 py-1 text-xs text-[var(--color-primary)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          todos os membros
                        </span>
                      )}
                      {context.isOwner && !isOwner && (
                        <form
                          action={async (formData) => {
                            "use server";
                            await removeGymStaff(formData);
                          }}
                        >
                          <input type="hidden" name="staff_id" value={row.id} />
                          <button
                            type="submit"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] text-[var(--color-muted)] hover:border-red-400/40 hover:text-red-300"
                            title="Remover da equipe"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-5">
          <div className="mb-5 flex items-center gap-3">
            <UserPlus className="h-5 w-5 text-[var(--color-primary)]" />
            <div>
              <h2 className="font-semibold">Adicionar profissional</h2>
              <p className="text-xs text-[var(--color-muted)]">Use telefone com DDD. Se a pessoa nao existir, fica pendente.</p>
            </div>
          </div>

          <form
            action={async (formData) => {
              "use server";
              await addGymStaff(formData);
            }}
            className="space-y-4"
          >
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Nome</span>
              <input
                name="name"
                required
                disabled={!context.isOwner}
                placeholder="Ex: Lucas Mendes"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-primary)] disabled:opacity-60"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Telefone</span>
              <input
                name="phone"
                required
                disabled={!context.isOwner}
                placeholder="(11) 99999-9999"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-primary)] disabled:opacity-60"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">Papel</span>
              <select
                name="staff_role"
                disabled={!context.isOwner}
                defaultValue="trainer"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-primary)] disabled:opacity-60"
              >
                <option value="trainer">Personal</option>
                <option value="manager">Gestor</option>
              </select>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm">
              <input name="can_view_all_members" type="checkbox" disabled={!context.isOwner} className="mt-1" />
              <span>
                <strong className="block">Pode ver todos os membros</strong>
                <span className="text-xs text-[var(--color-muted)]">Indicado para coordenadores e gestores de unidade.</span>
              </span>
            </label>

            <button
              type="submit"
              disabled={!context.isOwner}
              className="w-full rounded-xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-[var(--color-on-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Adicionar a equipe
            </button>
          </form>
        </aside>
      </section>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg2)] px-4 py-3">
      <strong className="block text-xl">{value}</strong>
      <span className="text-[11px] uppercase tracking-wider text-[var(--color-muted)]">{label}</span>
    </div>
  );
}
