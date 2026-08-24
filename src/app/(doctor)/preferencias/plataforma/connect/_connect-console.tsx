"use client";

import { useState } from "react";
import { Copy, KeyRound, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { CONNECT_SCOPES } from "@/lib/connect/scopes";

type ConnectApp = {
  id: string;
  name: string;
  description: string | null;
  website_url: string | null;
  support_email: string | null;
  client_id: string;
  client_secret_prefix: string;
  allowed_scopes: string[];
  status: string;
  production_enabled: boolean;
  created_at: string;
  revoked_at: string | null;
  connect_app_redirect_uris?: Array<{ id: string; redirect_uri: string }>;
};

interface Props {
  initialApps: ConnectApp[];
  siteUrl: string;
  stats: {
    apps: number;
    activeConsents: number;
    activities: number;
    biometrics: number;
    sleep: number;
    finance: number;
    management: number;
  };
}

export function ConnectConsole({ initialApps, siteUrl, stats }: Props) {
  const [apps, setApps] = useState(initialApps);
  const [name, setName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [redirectUris, setRedirectUris] = useState(`${siteUrl.replace(/\/$/, "")}/connect/callback`);
  const [scopes, setScopes] = useState<string[]>(["read:profile", "write:activities", "write:biometrics", "write:sleep"]);
  const [saving, setSaving] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function createApp() {
    setSaving(true);
    setError(null);
    setNewSecret(null);
    try {
      const res = await fetch("/api/connect/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          website_url: websiteUrl || null,
          support_email: supportEmail || null,
          redirect_uris: redirectUris.split("\n").map((uri) => uri.trim()).filter(Boolean),
          scopes,
        }),
      });
      const data = (await res.json()) as { app?: ConnectApp; client_secret?: string; error?: string; detail?: string };
      if (!res.ok || !data.app || !data.client_secret) {
        setError(data.detail ?? data.error ?? "Nao foi possivel criar o app.");
        return;
      }
      setApps([data.app, ...apps]);
      setNewSecret(data.client_secret);
      setName("");
      setWebsiteUrl("");
      setSupportEmail("");
    } finally {
      setSaving(false);
    }
  }

  async function revokeApp(id: string) {
    if (!confirm("Revogar este app? Tokens e consentimentos ativos serao invalidados.")) return;
    const res = await fetch(`/api/connect/apps/${id}`, { method: "DELETE" });
    if (res.ok) {
      setApps(apps.map((app) => (app.id === id ? { ...app, status: "revoked", revoked_at: new Date().toISOString() } : app)));
    }
  }

  function toggleScope(scope: string) {
    setScopes((current) =>
      current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope],
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-3 md:grid-cols-4">
        {[
          { label: "Apps", value: stats.apps, hint: "clientes criados" },
          { label: "Consentimentos", value: stats.activeConsents, hint: "pacientes ativos" },
          { label: "Saude", value: stats.activities + stats.biometrics + stats.sleep, hint: "atividade + biometria + sono" },
          { label: "Negocio", value: stats.finance + stats.management, hint: "financeiro + gestao" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-card border p-4"
            style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}
          >
            <p className="label-eyebrow">{item.label}</p>
            <p className="mt-2 font-syne text-3xl font-extrabold text-text-primary">{item.value.toLocaleString("pt-BR")}</p>
            <p className="mt-1 text-xs text-text-muted">{item.hint}</p>
          </div>
        ))}
      </section>

      <section className="rounded-card border p-5" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-primary/10 text-brand-primary">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="font-syne text-lg font-bold text-text-primary">Criar app Apexy Connect</h2>
            <p className="mt-1 text-sm text-text-muted">
              Gere credenciais para parceiros enviarem atividades, biometria, sono, financeiro e eventos de gestao com consentimento do usuario.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Field label="Nome do app" value={name} onChange={setName} placeholder="Academia, relogio, CRM..." />
          <Field label="Site" value={websiteUrl} onChange={setWebsiteUrl} placeholder="https://empresa.com" />
          <Field label="E-mail de suporte" value={supportEmail} onChange={setSupportEmail} placeholder="dev@empresa.com" />
          <label className="md:col-span-2">
            <span className="label-eyebrow mb-1 block">Redirect URIs</span>
            <textarea
              value={redirectUris}
              onChange={(event) => setRedirectUris(event.target.value)}
              rows={3}
              className="w-full rounded-input border bg-transparent px-3 py-2 text-sm text-text-primary"
              style={{ borderColor: "var(--color-border)" }}
            />
          </label>
        </div>

        <div className="mt-5">
          <p className="label-eyebrow mb-2">Escopos liberados</p>
          <div className="grid gap-2 md:grid-cols-2">
            {CONNECT_SCOPES.map((scope) => (
              <label
                key={scope.value}
                className="flex cursor-pointer items-start gap-2 rounded-input border p-3"
                style={{ borderColor: "var(--color-border)" }}
              >
                <input
                  type="checkbox"
                  checked={scopes.includes(scope.value)}
                  onChange={() => toggleScope(scope.value)}
                  className="mt-0.5 accent-brand-primary"
                />
                <span>
                  <span className="block text-xs font-semibold text-text-primary">{scope.label}</span>
                  <span className="block text-[11px] leading-relaxed text-text-muted">{scope.description}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {newSecret && (
          <div className="mt-5 rounded-input border border-brand-primary/30 bg-brand-primary/10 p-3">
            <p className="text-xs font-semibold text-text-primary">Client secret criado. Salve agora:</p>
            <code className="mt-2 block break-all rounded bg-black/30 p-2 font-mono text-[11px] text-brand-primary">{newSecret}</code>
          </div>
        )}
        {error && <p className="mt-4 text-sm text-danger">{error}</p>}

        <button
          onClick={createApp}
          disabled={saving || name.trim().length < 2 || scopes.length === 0}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-input bg-brand-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          Criar app
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="font-syne text-lg font-bold text-text-primary">Apps cadastrados</h2>
        {apps.length === 0 ? (
          <div className="rounded-card border p-5 text-sm text-text-muted" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
            Nenhum app criado ainda.
          </div>
        ) : (
          apps.map((app) => (
            <article key={app.id} className="rounded-card border p-4" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <KeyRound size={15} className="text-brand-primary" />
                    <h3 className="font-semibold text-text-primary">{app.name}</h3>
                    <span className="rounded-full border px-2 py-0.5 text-[10px] uppercase text-text-muted" style={{ borderColor: "var(--color-border)" }}>
                      {app.status}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-text-muted">{app.client_id}</p>
                  <p className="mt-1 text-[11px] text-text-faint">secret prefix: {app.client_secret_prefix}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {app.allowed_scopes.map((scope) => (
                      <span key={scope} className="rounded-full bg-[var(--material-control)] px-2 py-1 font-mono text-[10px] text-text-muted">
                        {scope}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(app.client_id)}
                    className="inline-flex h-9 items-center gap-1 rounded-input border px-3 text-xs text-text-primary"
                    style={{ borderColor: "var(--color-border)" }}
                  >
                    <Copy size={13} /> Client ID
                  </button>
                  {!app.revoked_at && (
                    <button
                      onClick={() => revokeApp(app.id)}
                      className="inline-flex h-9 items-center gap-1 rounded-input border border-danger/30 px-3 text-xs text-danger"
                    >
                      <Trash2 size={13} /> Revogar
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label>
      <span className="label-eyebrow mb-1 block">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-input border bg-transparent px-3 py-2 text-sm text-text-primary"
        style={{ borderColor: "var(--color-border)" }}
      />
    </label>
  );
}
