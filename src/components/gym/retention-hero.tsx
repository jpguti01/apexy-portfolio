interface RetentionHeroProps {
  churnDiffPct: number;
  adoptionRatePct: number;
  weeklyActiveRatePct: number;
  totalMembers: number;
}

export function RetentionHero({
  churnDiffPct,
  adoptionRatePct,
  weeklyActiveRatePct,
  totalMembers,
}: RetentionHeroProps) {
  return (
    <div className="p-8 rounded-2xl bg-[var(--color-bg2)] border border-[var(--color-border)]">
      <div className="text-sm text-[var(--color-muted)] mb-2">Insight principal</div>
      <div className="text-3xl md:text-5xl font-semibold leading-tight">
        Membros que usam o Apex têm <span className="text-[var(--color-primary)]">{churnDiffPct}%</span> menos
        chance de cancelar.
      </div>
      <div className="mt-2 text-sm text-[var(--color-muted)]">
        Comparação de cancelamento entre membros app-active (últimos 7 dias) e app-inactive.
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-[var(--color-border)]">
          <div className="text-xs uppercase text-[var(--color-muted)]">Total de membros</div>
          <div className="text-2xl font-semibold mt-1">{totalMembers}</div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--color-border)]">
          <div className="text-xs uppercase text-[var(--color-muted)]">Adoção do app</div>
          <div className="text-2xl font-semibold mt-1">{adoptionRatePct}%</div>
        </div>
        <div className="p-4 rounded-xl border border-[var(--color-border)]">
          <div className="text-xs uppercase text-[var(--color-muted)]">Ativos esta semana</div>
          <div className="text-2xl font-semibold mt-1">{weeklyActiveRatePct}%</div>
        </div>
      </div>
    </div>
  );
}
