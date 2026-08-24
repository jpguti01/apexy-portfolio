import { Users } from "lucide-react";

interface UserStat {
  profileId: string;
  name: string | null;
  role: string | null;
  count: number;
  lastUsed: string;
}

function formatRelative(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function roleColor(role: string | null): string {
  switch (role) {
    case "admin": return "rgb(244 63 94)";
    case "doctor": return "rgb(168 85 247)";
    case "patient": return "rgb(212 245 106)";
    default: return "rgb(150 150 150)";
  }
}

export function TopUsersCard({ users }: { users: UserStat[] }) {
  if (users.length === 0) {
    return (
      <section
        className="rounded-card border p-5"
        style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
      >
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <Users size={14} className="text-text-muted" />
          Top usuários
        </h2>
        <p className="text-sm text-text-muted">Sem usuários ativos.</p>
      </section>
    );
  }

  const maxCount = users[0].count;

  return (
    <section
      className="rounded-card border p-5"
      style={{ background: "var(--color-bg2)", borderColor: "var(--color-border)" }}
    >
      <header className="mb-4">
        <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
          <Users size={14} className="text-text-muted" />
          Top usuários ativos
        </h2>
        <p className="text-[11px] text-text-muted">Mais chamadas ao agente (top 10)</p>
      </header>

      <div className="space-y-2">
        {users.map((u, idx) => {
          const pct = (u.count / maxCount) * 100;
          const color = roleColor(u.role);
          return (
            <div key={u.profileId}>
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-text-muted/60 tabular-nums w-4 text-right">{idx + 1}</span>
                  <span className="text-text-primary truncate">
                    {u.name || u.profileId.slice(0, 8)}
                  </span>
                  {u.role && (
                    <span
                      className="text-[9px] uppercase tracking-widest px-1 rounded"
                      style={{ background: `${color}20`, color }}
                    >
                      {u.role}
                    </span>
                  )}
                </div>
                <span className="text-text-muted tabular-nums">
                  {u.count.toLocaleString("pt-BR")}
                  <span className="ml-1.5 text-text-muted/50">· {formatRelative(u.lastUsed)}</span>
                </span>
              </div>
              <div
                className="h-1 rounded-full overflow-hidden"
                style={{ background: "var(--color-border)" }}
              >
                <div className="h-full" style={{ width: `${pct}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
