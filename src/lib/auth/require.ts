import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canAccess, getHomePathForRole, isValidRole, type Portal, type Role } from "./rbac";

type ProfileRow = {
  id: string;
  name: string;
  role: string;
  locale: string | null;
  avatar_url: string | null;
  tutorial_completed_at: string | null;
};

type AuthContext = {
  userId: string;
  profile: ProfileRow & { role: Role };
};

/**
 * Carrega o usuário autenticado e seu profile. Redireciona para /login
 * se não houver sessão ou se o profile não existir / role inválido.
 *
 * NUNCA use o role vindo de formulário, cookie customizado ou query string.
 * O role é sempre lido do DB a partir do user autenticado.
 */
export async function requireUser(): Promise<AuthContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, role, locale, avatar_url, tutorial_completed_at")
    .eq("user_id", user.id)
    .single();

  if (!profile || !isValidRole(profile.role)) {
    redirect("/login");
  }

  return {
    userId: user.id,
    profile: profile as ProfileRow & { role: Role },
  };
}

/**
 * Mesma garantia de requireUser + valida que o role do usuário pode acessar
 * o portal informado. Se não puder, redireciona para /acesso-negado
 * (com o portal tentado na query para UX).
 *
 * Use em todos os layouts de área restrita:
 *   const { profile } = await requirePortal("patient");
 */
export async function requirePortal(portal: Portal): Promise<AuthContext> {
  const ctx = await requireUser();

  if (!canAccess(ctx.profile.role, portal)) {
    const dest = new URL(
      `/acesso-negado?portal=${portal}&role=${ctx.profile.role}`,
      "http://local"
    );
    redirect(dest.pathname + dest.search);
  }

  return ctx;
}

/**
 * Helper para API routes e server actions: garante que o usuário é de um
 * role específico. Retorna { ok: false, status } em vez de redirecionar,
 * permitindo responder JSON.
 */
type ApiAuthResult =
  | { ok: true; ctx: AuthContext }
  | { ok: false; status: 401 | 403 };

export async function requireRoleApi(
  allowed: readonly Role[]
): Promise<ApiAuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, status: 401 };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, role, locale, avatar_url, tutorial_completed_at")
    .eq("user_id", user.id)
    .single();

  if (!profile || !isValidRole(profile.role)) return { ok: false, status: 401 };
  if (!allowed.includes(profile.role)) return { ok: false, status: 403 };

  return {
    ok: true,
    ctx: {
      userId: user.id,
      profile: profile as ProfileRow & { role: Role },
    },
  };
}

export async function requireUserApi(): Promise<ApiAuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, status: 401 };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, role, locale, avatar_url, tutorial_completed_at")
    .eq("user_id", user.id)
    .single();

  if (!profile || !isValidRole(profile.role)) return { ok: false, status: 401 };

  return {
    ok: true,
    ctx: {
      userId: user.id,
      profile: profile as ProfileRow & { role: Role },
    },
  };
}

export { getHomePathForRole };
