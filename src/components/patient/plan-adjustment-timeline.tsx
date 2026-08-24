interface PlanEntry {
  id: string;
  title: string;
  valid_from: string;
}

interface Props {
  plans: PlanEntry[];
}

export function PlanAdjustmentTimeline({ plans }: Props) {
  if (!plans || plans.length === 0) return null;

  const sorted = [...plans].sort(
    (a, b) => new Date(b.valid_from).getTime() - new Date(a.valid_from).getTime()
  );

  return (
    <div className="bg-surface rounded-card border border-[var(--color-border)] p-5">
      <p className="text-xs font-semibold text-text-muted uppercase tracking-widest mb-4">
        Histórico de Planos
      </p>
      <div className="space-y-3">
        {sorted.map((plan, i) => (
          <div key={plan.id} className="flex gap-3 items-start">
            <div className="flex flex-col items-center">
              <div
                className={`w-2 h-2 rounded-full flex-shrink-0 mt-1 ${
                  i === 0 ? "bg-brand-primary" : "bg-[var(--color-border-mid)]"
                }`}
              />
              {i < sorted.length - 1 && (
                <div className="w-px flex-1 bg-[var(--material-active)] mt-1 min-h-[24px]" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-text-primary">{plan.title}</p>
              <p className="text-xs text-text-muted mt-0.5">
                {new Date(plan.valid_from).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
