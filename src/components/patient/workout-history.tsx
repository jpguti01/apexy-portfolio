import { CheckCircle, Dumbbell } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

interface Completion {
  id: string;
  title: string | null;
  plan_id: string | null;
  duration_min: number | null;
  notes: string | null;
  completed_at: string | null;
}

interface Plan {
  id: string;
  title: string;
}

interface Props {
  completions: Completion[];
  plans: Plan[];
}

export function WorkoutHistory({ completions, plans }: Props) {
  const planTitles = new Map(plans.map((p) => [p.id, p.title]));

  return (
    <div className="space-y-3 pb-4">
      <h2 className="text-sm font-semibold text-text-primary">Histórico de treinos</h2>

      {completions.length === 0 ? (
        <EmptyState
          compact
          icon={Dumbbell}
          eyebrow="Histórico limpo"
          title="Seu primeiro treino registrado vai aparecer aqui"
          description="Conclua o treino de hoje ou registre uma sessão avulsa para começar sua linha de evolução."
          action={{ label: "Abrir treino de hoje", href: "/treino" }}
        />
      ) : (
        <div className="space-y-2">
          {completions.map((c) => {
            const name =
              c.title ??
              (c.plan_id ? planTitles.get(c.plan_id) : null) ??
              "Treino";

            const date = new Date(c.completed_at ?? Date.now());
            const dateStr = date.toLocaleDateString("pt-BR", {
              weekday: "short",
              day: "2-digit",
              month: "short",
            });
            const timeStr = date.toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={c.id}
                className="bg-surface rounded-card border border-[var(--color-border)] p-4 flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-brand-primary-soft-10 flex items-center justify-center flex-shrink-0">
                  {c.plan_id ? (
                    <Dumbbell size={14} className="text-brand-primary" />
                  ) : (
                    <CheckCircle size={14} className="text-brand-primary" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-text-muted capitalize">{dateStr} · {timeStr}</p>
                    {c.duration_min && (
                      <span className="text-[10px] text-brand-primary bg-brand-primary-soft-10 px-1.5 py-0.5 rounded-badge">
                        {c.duration_min} min
                      </span>
                    )}
                  </div>
                  {c.notes && (
                    <p className="text-xs text-text-muted/70 mt-0.5 truncate italic">{c.notes}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
