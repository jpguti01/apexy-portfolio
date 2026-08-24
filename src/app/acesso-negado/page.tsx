import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/auth/require";
import { getHomePathForRole, type Portal } from "@/lib/auth/rbac";

const PORTAL_LABEL: Record<Portal, string> = {
  patient: "Portal do Paciente",
  doctor: "Área do Especialista",
  admin: "Acesso Administrativo",
};

const ROLE_LABEL: Record<string, string> = {
  patient: "Paciente",
  doctor: "Especialista",
  admin: "Administrador",
};

type SearchParams = { portal?: string; role?: string };

export default async function AcessoNegadoPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // Mostra a página apenas para quem está logado; não-logado volta pro login.
  const { profile } = await requireUser();
  const params = await searchParams;

  const portalAttempted = (params.portal ?? "") as Portal;
  const portalLabel = PORTAL_LABEL[portalAttempted];
  const homePath = getHomePathForRole(profile.role);
  const roleLabel = ROLE_LABEL[profile.role] ?? profile.role;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="w-16 h-16 rounded-full bg-danger/10 border border-danger/30 flex items-center justify-center mx-auto mb-6">
          <ShieldAlert size={28} className="text-danger" />
        </div>

        <h1 className="text-xl font-semibold text-text-primary mb-2">
          Acesso restrito
        </h1>

        <p className="text-sm text-text-muted leading-relaxed mb-1">
          Você está logado como <span className="text-text-primary font-medium">{roleLabel}</span>
          {portalLabel ? (
            <>
              {" "}e essa área é reservada ao{" "}
              <span className="text-text-primary font-medium">{portalLabel}</span>.
            </>
          ) : (
            "."
          )}
        </p>
        <p className="text-sm text-text-muted leading-relaxed mb-8">
          Se você acredita que deveria ter acesso, fale com o administrador.
        </p>

        <Link
          href={homePath}
          className="inline-block w-full bg-brand-primary text-on-primary font-semibold py-3 rounded-input text-sm"
        >
          Voltar para minha área
        </Link>

        <form action="/api/auth/signout" method="post" className="mt-3">
          <button
            type="submit"
            className="w-full text-xs text-text-muted hover:text-text-primary transition-colors py-2"
          >
            Sair da conta
          </button>
        </form>
      </div>
    </div>
  );
}
