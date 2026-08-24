import {
  CalendarClock,
  Camera,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  FileText,
  FlaskConical,
  MessageSquareText,
  Ruler,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export type PatientTimelineKind =
  | "checkin"
  | "meal"
  | "workout"
  | "appointment"
  | "payment"
  | "plan"
  | "exam"
  | "photo"
  | "medical";

export type PatientTimelineEvent = {
  id: string;
  kind: PatientTimelineKind;
  occurredAt: string;
  title: string;
  description: string;
  meta?: string | null;
  tone?: "success" | "warning" | "danger" | "neutral" | "accent" | "purple";
};

const KIND_META: Record<PatientTimelineKind, { label: string; icon: LucideIcon }> = {
  checkin: { label: "Check-in", icon: CheckCircle2 },
  meal: { label: "Nutricao", icon: Utensils },
  workout: { label: "Treino", icon: Dumbbell },
  appointment: { label: "Consulta", icon: CalendarClock },
  payment: { label: "Financeiro", icon: CreditCard },
  plan: { label: "Plano", icon: FileText },
  exam: { label: "Exame", icon: FlaskConical },
  photo: { label: "Foto", icon: Camera },
  medical: { label: "Prontuario", icon: MessageSquareText },
};

const TONE_CLASS: Record<NonNullable<PatientTimelineEvent["tone"]>, string> = {
  success: "border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.10)] text-brand-primary",
  warning: "border-brand-orange/28 bg-brand-orange/10 text-brand-orange",
  danger: "border-brand-red/28 bg-brand-red/10 text-brand-red",
  neutral: "border-white/10 bg-white/[0.045] text-text-muted",
  accent: "border-[rgb(var(--color-primary-rgb)/0.28)] bg-[rgb(var(--color-primary-rgb)/0.10)] text-brand-primary",
  purple: "border-purple-400/25 bg-purple-400/10 text-purple-300",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function latestByKind(events: PatientTimelineEvent[]) {
  const seen = new Set<PatientTimelineKind>();
  return events.filter((event) => {
    if (seen.has(event.kind)) return false;
    seen.add(event.kind);
    return true;
  });
}

export function PatientTimelineSection({ events }: { events: PatientTimelineEvent[] }) {
  const recent = events.slice(0, 40);
  const kindSummary = latestByKind(recent);
  const lastCheckin = recent.find((event) => event.kind === "checkin");
  const lastMeal = recent.find((event) => event.kind === "meal");
  const lastWorkout = recent.find((event) => event.kind === "workout");

  return (
    <section className="space-y-4">
      <div className="relative overflow-hidden rounded-card theme-accent-panel p-5">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[rgb(var(--color-primary-rgb)/0.12)] blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">
              <Ruler size={13} />
              Feed 360 do paciente
            </p>
            <h2 className="mt-2 font-syne text-3xl font-bold tracking-tight text-text-primary">
              Linha do tempo clinica em 10 segundos.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
              Check-ins, refeicoes, treinos, pagamentos, exames, fotos e planos em uma leitura unica antes da consulta.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center sm:min-w-[420px]">
            <SummaryPill label="Check-in" value={lastCheckin ? shortDate(lastCheckin.occurredAt) : "-"} />
            <SummaryPill label="Refeicao" value={lastMeal ? shortDate(lastMeal.occurredAt) : "-"} />
            <SummaryPill label="Treino" value={lastWorkout ? shortDate(lastWorkout.occurredAt) : "-"} />
          </div>
        </div>

        {kindSummary.length > 0 && (
          <div className="relative mt-5 flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-4">
            {kindSummary.map((event) => {
              const meta = KIND_META[event.kind];
              const Icon = meta.icon;
              return (
                <span
                  key={`${event.kind}-${event.id}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.10em] ${TONE_CLASS[event.tone ?? "neutral"]}`}
                >
                  <Icon size={11} />
                  {meta.label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {recent.length === 0 ? (
        <div className="rounded-card border border-dashed border-[var(--theme-border-soft)] bg-surface/70 p-8 text-center">
          <p className="font-syne text-lg font-bold text-text-primary">Timeline ainda sem eventos.</p>
          <p className="mt-1 text-sm text-text-muted">
            Check-ins, refeicoes, treinos e consultas vao aparecer aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-card border border-[var(--color-border)] bg-surface/80 backdrop-blur-xl">
          <div className="absolute bottom-0 left-[30px] top-0 w-px bg-[linear-gradient(180deg,transparent,rgb(var(--color-primary-rgb)/0.24),transparent)]" />
          <ul className="divide-y divide-[var(--color-hairline)]">
            {recent.map((event) => {
              const meta = KIND_META[event.kind];
              const Icon = meta.icon;
              return (
                <li key={event.id} className="group relative grid gap-3 px-5 py-4 transition-colors hover:bg-[rgb(var(--color-primary-rgb)/0.035)] sm:grid-cols-[44px_138px_minmax(0,1fr)_auto] sm:items-center">
                  <div className={`relative z-10 grid h-10 w-10 place-items-center rounded-2xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${TONE_CLASS[event.tone ?? "neutral"]}`}>
                    <Icon size={16} />
                  </div>
                  <div className="text-xs">
                    <p className="font-mono font-semibold text-text-primary">{formatDateTime(event.occurredAt)}</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-widest text-text-muted">{meta.label}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-text-primary transition-colors group-hover:text-brand-primary">{event.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-muted">{event.description}</p>
                  </div>
                  {event.meta && (
                    <span className="justify-self-start rounded-full border border-[var(--theme-border-soft)] bg-[var(--material-control)] px-2.5 py-1 text-[10px] font-semibold text-text-muted sm:justify-self-end">
                      {event.meta}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl theme-subpanel px-3 py-2">
      <p className="font-syne text-lg font-bold text-text-primary">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-[0.10em] text-text-muted">{label}</p>
    </div>
  );
}
