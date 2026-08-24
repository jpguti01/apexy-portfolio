import Link from "next/link";
import { ArrowLeft, BookOpen, KeyRound, ShieldCheck, Webhook } from "lucide-react";

export const dynamic = "force-static";

export default function ApexyConnectDocsPage() {
  return (
    <main data-design="2.0" className="mx-auto max-w-4xl px-6 pb-28 pt-10 text-text-primary md:pt-16">
      <Link href="/connect/apps" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-text-muted hover:text-text-primary">
        <ArrowLeft size={14} /> Apexy Connect
      </Link>

      <div className="mb-8 flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-primary/10 text-brand-primary">
          <BookOpen size={19} />
        </div>
        <div>
          <p className="label-eyebrow text-brand-primary">API v1</p>
          <h1 className="mt-1 font-syne text-3xl font-extrabold md:text-4xl">Apexy Connect</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Camada propria para parceiros enviarem atividade, biometria, sono, financeiro e gestao para a Apexy com OAuth, consentimento e auditoria.
          </p>
        </div>
      </div>

      <section className="grid gap-3 md:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Consentimento", body: "O paciente aprova escopos limitados e pode revogar quando quiser." },
          { icon: KeyRound, title: "Tokens", body: "Access token curto, refresh token rotativo e segredo salvo apenas como hash." },
          { icon: Webhook, title: "Dados", body: "Atividades alimentam historico, check-in e dashboards de operacao." },
        ].map((item) => (
          <div key={item.title} className="rounded-card border p-5" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
            <item.icon className="text-brand-primary" size={18} />
            <h2 className="mt-3 font-syne text-lg font-bold">{item.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-text-muted">{item.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-card border p-5" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
        <h2 className="font-syne text-xl font-bold">Fluxo OAuth</h2>
        <ol className="mt-4 space-y-3 text-sm text-text-muted">
          <li>1. Crie o app em <code className="font-mono text-text-primary">/connect/apps</code>.</li>
          <li>2. Redirecione o usuario para <code className="font-mono text-text-primary">/connect/authorize</code> com <code>client_id</code>, <code>redirect_uri</code> e <code>scope</code>.</li>
          <li>3. Troque o <code>code</code> em <code className="font-mono text-text-primary">POST /api/public/v1/oauth/token</code>.</li>
          <li>4. Use <code>Authorization: Bearer apx_at_...</code> nos endpoints publicos.</li>
        </ol>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <Endpoint method="GET" path="/api/public/v1/me" scope="read:profile" />
        <Endpoint method="GET/POST" path="/api/public/v1/activities" scope="read:activities / write:activities" />
        <Endpoint method="GET/POST" path="/api/public/v1/biometrics" scope="read:biometrics / write:biometrics" />
        <Endpoint method="GET/POST" path="/api/public/v1/sleep" scope="read:sleep / write:sleep" />
        <Endpoint method="POST" path="/api/public/v1/finance/events" scope="write:finance" />
        <Endpoint method="POST" path="/api/public/v1/management/events" scope="write:management" />
      </section>

      <section className="mt-8 rounded-card border p-5" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
        <h2 className="font-syne text-xl font-bold">Exemplo rapido</h2>
        <pre className="mt-4 overflow-x-auto rounded-input bg-black/40 p-4 text-xs text-text-muted">
{`curl -X POST https://apexy.app/api/public/v1/activities \\
  -H "Authorization: Bearer apx_at_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "external_id": "partner-workout-123",
    "kind": "strength",
    "title": "Treino A",
    "occurred_at": "2026-07-13T10:00:00.000Z",
    "duration_seconds": 3900,
    "calories_kcal": 420
  }'`}
        </pre>
        <p className="mt-3 text-xs text-text-muted">
          A referencia completa esta versionada em <code className="font-mono text-text-primary">docs/apexy-connect-v1.md</code>.
        </p>
      </section>
    </main>
  );
}

function Endpoint({ method, path, scope }: { method: string; path: string; scope: string }) {
  return (
    <div className="rounded-card border p-4" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-primary">{method}</p>
      <p className="mt-2 break-all font-mono text-sm text-text-primary">{path}</p>
      <p className="mt-2 text-xs text-text-muted">Escopo: {scope}</p>
    </div>
  );
}
