"use client";

import { useState } from "react";
import { ArrowRight, Loader2, ShieldCheck, X } from "lucide-react";

interface Props {
  appName: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  state?: string | null;
  codeChallenge?: string | null;
  codeChallengeMethod?: string | null;
  scopes: Array<{ value: string; label: string; description: string }>;
}

export function AuthorizeClient(props: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function approve() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/connect/oauth/authorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: props.clientId,
          redirect_uri: props.redirectUri,
          scope: props.scope,
          state: props.state,
          code_challenge: props.codeChallenge,
          code_challenge_method: props.codeChallengeMethod,
        }),
      });
      const data = (await res.json()) as { redirect_url?: string; error?: string };
      if (!res.ok || !data.redirect_url) {
        setError(data.error ?? "Nao foi possivel autorizar este app.");
        return;
      }
      window.location.href = data.redirect_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setLoading(false);
    }
  }

  function deny() {
    const url = new URL(props.redirectUri);
    url.searchParams.set("error", "access_denied");
    if (props.state) url.searchParams.set("state", props.state);
    window.location.href = url.toString();
  }

  return (
    <div className="space-y-5">
      <div className="rounded-card border p-4" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-primary/10 text-brand-primary">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="font-syne text-lg font-bold text-text-primary">{props.appName} quer conectar ao Apexy</h2>
            <p className="mt-1 text-sm leading-relaxed text-text-muted">
              Revise as permissoes abaixo. Voce pode revogar este acesso depois em Conta &gt; Aplicativos conectados.
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-card border divide-y" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
        {props.scopes.map((scope) => (
          <div key={scope.value} className="p-4">
            <p className="text-sm font-semibold text-text-primary">{scope.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">{scope.description}</p>
            <p className="mt-2 font-mono text-[10px] text-text-faint">{scope.value}</p>
          </div>
        ))}
      </section>

      {error && (
        <div className="rounded-input border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          onClick={approve}
          disabled={loading}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-input bg-brand-primary px-5 text-sm font-semibold text-on-primary disabled:opacity-60"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
          Autorizar conexao
        </button>
        <button
          onClick={deny}
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-input border px-5 text-sm font-semibold text-text-primary"
          style={{ borderColor: "var(--color-border)" }}
        >
          <X size={16} />
          Cancelar
        </button>
      </div>
    </div>
  );
}
