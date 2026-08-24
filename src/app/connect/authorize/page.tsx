import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requirePortal } from "@/lib/auth/require";
import { createAdminClient } from "@/lib/supabase/server";
import { asConnectClient } from "@/lib/connect/database-extensions";
import { parseScopes, scopeLabels } from "@/lib/connect/scopes";
import { AuthorizeClient } from "./_authorize-client";

export const dynamic = "force-dynamic";

type SearchParams = {
  client_id?: string;
  redirect_uri?: string;
  scope?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
};

export default async function ConnectAuthorizePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePortal("patient");
  const sp = await searchParams;

  if (!sp.client_id || !sp.redirect_uri) {
    return <AuthorizeError title="Pedido incompleto" body="client_id e redirect_uri sao obrigatorios." />;
  }

  const admin = asConnectClient(createAdminClient());
  const { data: app } = await admin
    .from("connect_apps")
    .select("id, name, client_id, allowed_scopes, status, revoked_at")
    .eq("client_id", sp.client_id)
    .is("revoked_at", null)
    .maybeSingle();

  if (!app || app.status === "revoked" || app.status === "suspended") {
    return <AuthorizeError title="App indisponivel" body="Este aplicativo nao esta ativo no Apexy Connect." />;
  }

  const { data: redirectUri } = await admin
    .from("connect_app_redirect_uris")
    .select("id")
    .eq("app_id", app.id)
    .eq("redirect_uri", sp.redirect_uri)
    .maybeSingle();

  if (!redirectUri) {
    return <AuthorizeError title="Redirect URI invalida" body="O endereco de retorno nao esta cadastrado para este app." />;
  }

  const requested = parseScopes(sp.scope ?? "read:profile");
  const granted = requested.filter((scope) => (app.allowed_scopes as string[]).includes(scope));
  if (granted.length === 0) {
    return <AuthorizeError title="Escopos invalidos" body="O app pediu permissoes que nao estao liberadas." />;
  }

  return (
    <main data-design="2.0" className="min-h-screen bg-app text-text-primary">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-12">
        <div className="mb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-primary">Apexy Connect</p>
          <h1 className="mt-2 font-syne text-3xl font-extrabold">Conectar aplicativo</h1>
          <p className="mt-2 text-sm text-text-muted">
            Sua autorizacao cria um token com permissoes limitadas. O app nunca recebe sua senha do Apexy.
          </p>
        </div>

        <AuthorizeClient
          appName={app.name}
          clientId={app.client_id}
          redirectUri={sp.redirect_uri}
          scope={granted.join(" ")}
          state={sp.state ?? null}
          codeChallenge={sp.code_challenge ?? null}
          codeChallengeMethod={sp.code_challenge_method ?? null}
          scopes={scopeLabels(granted)}
        />
      </div>
    </main>
  );
}

function AuthorizeError({ title, body }: { title: string; body: string }) {
  return (
    <main data-design="2.0" className="min-h-screen bg-app text-text-primary">
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
        <div className="rounded-card border p-6" style={{ borderColor: "var(--color-border)", background: "var(--color-bg2)" }}>
          <AlertTriangle className="mb-3 text-amber-400" size={26} />
          <h1 className="font-syne text-2xl font-bold">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-text-muted">{body}</p>
          <Link
            href="/hoje"
            className="mt-5 inline-flex rounded-input bg-brand-primary px-4 py-2 text-sm font-semibold text-on-primary"
          >
            Voltar ao Apexy
          </Link>
        </div>
      </div>
    </main>
  );
}
