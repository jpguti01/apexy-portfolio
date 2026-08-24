import { Layers } from "lucide-react";

interface ScopeStat {
  scope: string;
  count: number;
  pct: number;
}

const SCOPE_META: Record<string, { label: string; color: string }> = {
  clinical: { label: "Clínico", color: "rgb(168 85 247)" },
  crm: { label: "CRM/Lead", color: "rgb(156 200 74)" },
  financial: { label: "Financeiro", color: "rgb(212 245 106)" },
  autofill: { label: "Autofill", color: "rgb(245 158 11)" },
  admin: { label: "Admin", color: "rgb(244 63 94)" },
  patient: { label: "Patient", color: "rgb(212 245 106)" },
  content: { label: "Content", color: "rgb(99 102 241)" },
  discovery: { label: "Discovery", color: "rgb(236 72 153)" },
  memory: { label: "Memory", color: "rgb(150 150 150)" },
  whisper: { label: "Whisper", color: "rgb(176 154 255)" },
  vision: { label: "Vision", color: "rgb(64 200 178)" },
};

export function ScopeBreakdownCard({ breakdown }: { breakdown: ScopeStat[] }) {
  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="mb-4">
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <Layers size={14} className="text-text-muted" />
          Por modo
        </h2>
        <p className="text-[11px] text-text-muted">Distribuição entre scopes do agente</p>
      </header>

      {breakdown.length === 0 ? (
        <p className="text-sm text-text-muted">Sem dados.</p>
      ) : (
        <div className="space-y-3">
          {breakdown.map((s) => {
            const meta = SCOPE_META[s.scope] ?? { label: s.scope, color: "rgb(150 150 150)" };
            return (
              <div key={s.scope}>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: meta.color }} />
                    <span className="text-text-primary font-medium">{meta.label}</span>
                  </span>
                  <span className="text-text-muted tabular-nums">
                    {s.count.toLocaleString("pt-BR")} · {s.pct.toFixed(0)}%
                  </span>
                </div>
                <div
                  className="h-1 rounded-full overflow-hidden"
                  style={{ background: "var(--color-border)" }}
                >
                  <div
                    className="h-full"
                    style={{ width: `${s.pct}%`, background: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
