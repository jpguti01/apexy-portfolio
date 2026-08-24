import { AlertTriangle } from "lucide-react";
import type { ApexAuditRow } from "../page";

function formatRelative(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function FailuresCard({ failures }: { failures: ApexAuditRow[] }) {
  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="mb-4">
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <AlertTriangle size={14} className="text-danger" />
          Falhas recentes
        </h2>
        <p className="text-[11px] text-text-muted">Últimas 20 chamadas com success=false</p>
      </header>

      {failures.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-brand-primary">✓ Sem falhas nos últimos 30 dias</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {failures.map((f) => (
            <article
              key={f.id}
              className="rounded-md border p-3 text-[11px]"
              style={{
                borderColor: "rgb(244 63 94 / 0.3)",
                background: "rgb(244 63 94 / 0.05)",
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-text-primary truncate max-w-[60%]">
                  {f.tool_name}
                </span>
                <span className="text-text-muted/60 text-[10px]">
                  {formatRelative(f.created_at)} · {f.scope}
                </span>
              </div>
              {f.result_text && (
                <p className="text-text-muted/80 leading-snug line-clamp-2">
                  {f.result_text.slice(0, 200)}
                </p>
              )}
              {f.role && (
                <span className="inline-block mt-1 text-[9px] uppercase tracking-widest text-text-muted/50">
                  {f.role}
                </span>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
