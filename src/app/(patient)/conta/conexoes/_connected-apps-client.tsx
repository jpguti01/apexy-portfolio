"use client";

import { useState } from "react";
import { ExternalLink, ShieldCheck, Trash2 } from "lucide-react";
import { scopeLabels } from "@/lib/connect/scopes";

type ConnectedApp = {
  id: string;
  status: string;
  scopes: string[];
  consented_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
  connect_apps: {
    name: string;
    website_url: string | null;
    support_email: string | null;
    client_id: string;
  } | null;
};

export function ConnectedAppsClient({ initialConsents }: { initialConsents: ConnectedApp[] }) {
  const [consents, setConsents] = useState(initialConsents);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function revoke(id: string) {
    setBusyId(id);
    const res = await fetch(`/api/connect/consents/${id}`, { method: "DELETE" });
    if (res.ok) {
      setConsents((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, status: "revoked", revoked_at: new Date().toISOString() }
            : item,
        ),
      );
    }
    setBusyId(null);
  }

  if (consents.length === 0) {
    return (
      <div className="rounded-card border p-6 text-sm text-text-muted" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
        Nenhum app externo conectado ainda.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {consents.map((consent) => {
        const app = consent.connect_apps;
        const revoked = consent.status === "revoked" || Boolean(consent.revoked_at);

        return (
          <article
            key={consent.id}
            className="rounded-card border p-5"
            style={{ borderColor: revoked ? "rgba(239,68,68,0.28)" : "var(--color-border)", background: "var(--color-bg2)" }}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-primary/10 text-brand-primary">
                    <ShieldCheck size={17} />
                  </div>
                  <div>
                    <h2 className="font-syne text-lg font-bold text-text-primary">{app?.name ?? "App externo"}</h2>
                    <p className="font-mono text-[11px] text-text-faint">{app?.client_id}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {scopeLabels(consent.scopes).map((scope) => (
                    <span key={scope.value} className="rounded-full bg-[var(--material-control)] px-2 py-1 text-[11px] text-text-muted">
                      {scope.label}
                    </span>
                  ))}
                </div>

                <p className="mt-4 text-xs text-text-muted">
                  Autorizado em {formatDate(consent.consented_at)}
                  {consent.last_used_at ? ` · ultimo uso ${formatDate(consent.last_used_at)}` : ""}
                </p>

                {app?.website_url && (
                  <a
                    href={app.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary"
                  >
                    Site do app <ExternalLink size={12} />
                  </a>
                )}
              </div>

              <button
                onClick={() => revoke(consent.id)}
                disabled={revoked || busyId === consent.id}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-input border px-4 text-xs font-semibold text-danger disabled:cursor-not-allowed disabled:opacity-45"
                style={{ borderColor: "rgba(239,68,68,0.3)" }}
              >
                <Trash2 size={14} />
                {revoked ? "Revogado" : busyId === consent.id ? "Revogando..." : "Revogar acesso"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
