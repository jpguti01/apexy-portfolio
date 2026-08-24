import { Wrench } from "lucide-react";

interface ToolStat {
  name: string;
  count: number;
  failures: number;
  failureRate: number;
  lastUsed: string;
}

function formatRelative(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function TopToolsCard({ tools }: { tools: ToolStat[] }) {
  if (tools.length === 0) {
    return (
      <section
        className="rounded-card border p-5"
        style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
      >
        <h2 className="text-base font-semibold text-text-primary mb-1">Top tools</h2>
        <p className="text-sm text-text-muted">Nenhuma chamada nos últimos 30 dias.</p>
      </section>
    );
  }

  const maxCount = tools[0].count;

  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="mb-4">
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <Wrench size={14} className="text-text-muted" />
          Top tools usadas
        </h2>
        <p className="text-[11px] text-text-muted">Ordenadas por volume (top 15)</p>
      </header>

      <div className="space-y-2">
        {tools.map((t) => {
          const pct = (t.count / maxCount) * 100;
          const hasFailures = t.failures > 0;
          return (
            <div key={t.name}>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="font-mono text-text-primary truncate max-w-[60%]">{t.name}</span>
                <span className="text-text-muted tabular-nums">
                  {t.count.toLocaleString("pt-BR")}
                  {hasFailures && (
                    <span className="ml-1.5 text-danger">
                      · {t.failures} falha{t.failures > 1 ? "s" : ""}
                    </span>
                  )}
                  <span className="ml-1.5 text-text-muted/50">· {formatRelative(t.lastUsed)}</span>
                </span>
              </div>
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ background: "var(--color-border)" }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${pct}%`,
                    background: hasFailures
                      ? "linear-gradient(90deg, rgb(168 85 247), rgb(244 63 94))"
                      : "linear-gradient(90deg, rgb(168 85 247), rgb(212 245 106))",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
