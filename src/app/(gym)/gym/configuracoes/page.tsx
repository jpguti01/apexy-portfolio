import { requireUser } from "@/lib/auth/require";
import { resolveActiveGymForProfile } from "@/lib/gym/context";
import { createClient } from "@/lib/supabase/server";
import { updateGymSettings } from "../actions";

export default async function ConfiguracoesPage() {
  const { profile } = await requireUser();
  const supabase = await createClient();
  const context = await resolveActiveGymForProfile(supabase, profile.id);
  if (!context) return null;

  const gym = context.gym;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-8 lg:p-12">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
          Operacao da unidade
        </p>
        <h1 className="text-3xl font-semibold">Configuracoes</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
          Dados centrais usados no portal da academia, convites, relatorios de retencao e fichas impressas.
        </p>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <form
          action={async (formData) => {
            "use server";
            await updateGymSettings(formData);
          }}
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6"
        >
          <div className="mb-6">
            <h2 className="text-lg font-semibold">Identidade da academia</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Mantenha nome, cidade e cor de marca consistentes com os materiais enviados aos membros.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="md:col-span-2">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Nome da unidade
              </span>
              <input
                name="name"
                required
                minLength={2}
                defaultValue={gym.name}
                disabled={!context.isOwner}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-primary)] disabled:opacity-60"
              />
            </label>

            <label>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Cidade
              </span>
              <input
                name="city"
                defaultValue={gym.city ?? ""}
                disabled={!context.isOwner}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm outline-none focus:border-[var(--color-primary)] disabled:opacity-60"
              />
            </label>

            <label>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                UF
              </span>
              <input
                name="state"
                maxLength={2}
                defaultValue={gym.state ?? ""}
                disabled={!context.isOwner}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-sm uppercase outline-none focus:border-[var(--color-primary)] disabled:opacity-60"
              />
            </label>

            <label>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Cor principal
              </span>
              <input
                name="primary_color"
                type="color"
                defaultValue={gym.primary_color ?? "#B8FF3B"}
                disabled={!context.isOwner}
                className="h-12 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 disabled:opacity-60"
              />
            </label>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Plano
              </span>
              <strong className="mt-2 block text-lg capitalize">{gym.plan_tier}</strong>
              <span className="text-xs text-[var(--color-muted)]">Status: {gym.status}</span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[var(--color-border)] pt-5">
            <p className="text-xs text-[var(--color-muted)]">
              {context.isOwner
                ? "Alteracoes atualizam o portal imediatamente."
                : "Somente o dono da academia pode editar."}
            </p>
            <button
              type="submit"
              disabled={!context.isOwner}
              className="rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-on-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Salvar configuracoes
            </button>
          </div>
        </form>

        <aside className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg2)] p-6">
          <h2 className="text-lg font-semibold">Governanca</h2>
          <div className="mt-5 space-y-4 text-sm">
            <Info label="Seu papel" value={context.staff?.staff_role ?? "owner"} />
            <Info
              label="Acesso a membros"
              value={context.staff?.can_view_all_members || context.isOwner ? "Completo" : "Restrito"}
            />
            <Info label="Slug publico" value={gym.slug} />
            <Info label="Criada em" value={new Date(gym.created_at).toLocaleDateString("pt-BR")} />
          </div>
        </aside>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
      <span className="block text-xs uppercase tracking-wider text-[var(--color-muted)]">{label}</span>
      <strong className="mt-1 block text-sm">{value}</strong>
    </div>
  );
}
