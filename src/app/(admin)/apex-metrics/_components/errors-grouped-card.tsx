import { AlertOctagon } from "lucide-react";

export interface ErrorGroup {
  signature: string;
  count: number;
  lastSeen: string;
  tools: string[];
  sample: string;
}

function formatRelative(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function ErrorsGroupedCard({ groups }: { groups: ErrorGroup[] }) {
  if (groups.length === 0) {
    return (
      <section
        className="rounded-card border p-5"
        style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
      >
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <AlertOctagon size={14} className="text-text-muted" />
          Erros agrupados
        </h2>
        <p className="text-sm text-brand-primary mt-2">✓ Sem padrões de erro recorrentes nos últimos 30 dias.</p>
      </section>
    );
  }

  const maxCount = groups[0].count;

  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="mb-4">
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <AlertOctagon size={14} className="text-danger" />
          Erros agrupados
        </h2>
        <p className="text-[11px] text-text-muted">
          Agrupados por padrão do result_text · top 10 (count ≥ 2)
        </p>
      </header>

      <div className="space-y-3">
        {groups.map((g) => {
          const pct = (g.count / maxCount) * 100;
          return (
            <article
              key={g.signature}
              className="rounded-md border p-3"
              style={{
                borderColor: "rgb(244 63 94 / 0.25)",
                background: "rgb(244 63 94 / 0.04)",
              }}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-[12px] text-text-primary leading-snug line-clamp-2 flex-1 font-mono">
                  {g.sample}
                </p>
                <span className="text-[11px] text-danger font-semibold tabular-nums flex-shrink-0">
                  {g.count}×
                </span>
              </div>

              <div
                className="h-1 rounded-full overflow-hidden mb-2"
                style={{ background: "var(--color-border)" }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${pct}%`,
                    background: "linear-gradient(90deg, rgb(244 63 94), rgb(220 38 127))",
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-text-muted/70 gap-2">
                <div className="flex flex-wrap gap-1 min-w-0 flex-1">
                  {g.tools.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="font-mono text-[9px] px-1.5 py-0.5 rounded truncate max-w-[150px]"
                      style={{ background: "var(--color-bg2)", color: "var(--color-text)" }}
                    >
                      {t}
                    </span>
                  ))}
                  {g.tools.length > 3 && (
                    <span className="text-text-muted/50">+{g.tools.length - 3}</span>
                  )}
                </div>
                <span className="flex-shrink-0">último: {formatRelative(g.lastSeen)}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
