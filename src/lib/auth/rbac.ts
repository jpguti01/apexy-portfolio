/**
 * Fonte única de verdade para RBAC.
 *
 * Regras:
 * - patient → só acessa área do paciente
 * - doctor  → só acessa área do especialista
 * - admin   → acessa especialista E administrativo (não paciente)
 *
 * "Especialista" é o agrupamento visual do role `doctor`. A diferenciação
 * entre nutricionista e personal acontece dentro da área, via `doctors.specialty`.
 */

export type Role = "patient" | "doctor" | "admin";
export type Portal = "patient" | "doctor" | "admin";

export const ROLES: readonly Role[] = ["patient", "doctor", "admin"] as const;

export function isValidRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Matriz explícita de quais roles podem acessar cada portal. */
export const PORTAL_ACCESS: Record<Portal, readonly Role[]> = {
  patient: ["patient"],
  doctor: ["doctor", "admin"],
  admin: ["admin"],
};

export function canAccess(role: Role, portal: Portal): boolean {
  return PORTAL_ACCESS[portal].includes(role);
}

/** Home canônica de cada role após login. */
const HOME_BY_ROLE: Record<Role, string> = {
  patient: "/hoje",
  doctor: "/dashboard",
  admin: "/crm",
};

export function getHomePathForRole(role: Role): string {
  return HOME_BY_ROLE[role];
}

/**
 * Prefixos de URL agrupados por portal. Usado pelo middleware para saber
 * a qual portal uma URL pertence. Ordem importa: mais específico primeiro.
 *
 * IMPORTANTE: ao criar uma rota nova em `src/app/(patient|doctor|admin)/...`,
 * adicione o prefixo aqui. O layout protege, mas o middleware é a primeira linha.
 */
export const PORTAL_PREFIXES: Record<Portal, readonly string[]> = {
  patient: [
    "/hoje",
    "/nutricao",
    "/historico",
    "/suporte",
    "/treino",
    "/conta",
    "/plano-profissional",
    "/conquistas",
    "/progresso",
    "/onboarding",
    "/meu-plano",
  ],
  doctor: [
    "/pacientes",
    "/agenda",
    "/medico",
    "/prescricoes",
    "/dashboard",
    "/alimentos",
    "/exercicios",
    "/apex",
    "/apex-os",
    "/ganhos",
    "/preferencias",
  ],
  admin: ["/crm", "/financeiro", "/configuracoes", "/saude", "/feedbacks", "/updates", "/reviews-reports"],
};

/**
 * Retorna o portal ao qual um pathname pertence, ou null se não pertencer
 * a nenhum portal conhecido (páginas públicas, APIs, etc).
 */
export function getPortalForPath(pathname: string): Portal | null {
  for (const portal of ["admin", "doctor", "patient"] as const) {
    if (PORTAL_PREFIXES[portal].some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      return portal;
    }
  }
  return null;
}
