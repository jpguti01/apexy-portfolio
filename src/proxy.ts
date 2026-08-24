import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_SOURCE_COOKIE,
  ROUTE_LOCALE_HEADER,
  detectLocaleFromPathname,
  type Locale,
} from "@/i18n/config";
import { resolveLocalePreference } from "@/i18n/resolve";
import { UNITS_COOKIE } from "@/lib/units/config";
import { countryToSystem } from "@/lib/units/detect";
import { COUNTRY_COOKIE, readCountryFromHeaders } from "@/lib/geo/country";
import { SESSION_COOKIE, COOKIE_MAX_AGE } from "@/lib/marketplace/attribution";
import { INTERNATIONAL_PUBLIC_PATHS } from "@/lib/seo/markets";

const PUBLIC_ROUTES = ["/login", "/api/health", "/api/locale", "/api/webhooks/", "/api/cron/", "/api/mobile/", "/api/auth/email", "/api/auth/oauth-callback", "/api/auth/oauth-provider-url", "/api/auth/oauth-signup-draft", "/auth/confirm", "/auth/confirmed", "/redefinir-senha", "/api/unsubscribe", "/unsubscribe", "/api/nutri", "/api/share/", "/api/brand/", "/api/platform-stats", "/api/indexnow", "/api/prescricoes/plan-event", "/s/", "/atleta", "/opengraph-image", "/twitter-image", "/nutricionistas", "/profissionais", "/api/public/", "/robots.txt", "/sitemap.xml", "/feed.xml", "/legal/", "/manifest.webmanifest", "/sw.js", "/gym/claim/", "/academias", "/dev/", "/nutricionista-online", "/personal-trainer-online", "/app-de-dieta", "/app-de-treino", "/nutricionista-emagrecimento", "/blog", "/sobre", "/contato", "/imprensa", "/para-profissionais", "/api/leads/", "/api/newsletter/", "/precos"];

const PORTUGUESE_PUBLIC_PAGE_ROUTES = [
  "/",
  "/nutricionistas",
  "/profissionais",
  "/academias",
  "/nutricionista-online",
  "/personal-trainer-online",
  "/app-de-dieta",
  "/app-de-treino",
  "/nutricionista-emagrecimento",
  "/blog",
  "/sobre",
  "/contato",
  "/imprensa",
  "/para-profissionais",
  "/precos",
  "/legal",
] as const;

/**
 * Contas em loop infinito de onboarding (apenas QA).
 * Quando uma dessas contas conclui o onboarding, a proxy reseta o
 * patient row e devolve pra /onboarding na proxima request, criando
 * um ciclo perpetuo. Util pra testar o quiz repetidamente.
 *
 * Lista por user_id (auth.users.id). Adicionar e remover manualmente.
 */
const ONBOARDING_LOOP_USER_IDS = new Set<string>([
  "c792ad49-cc19-47dc-aaa6-861daa7504f1", // uplyftdigital@gmail.com
]);

// Catálogo Fase 2 — `/@handle` (e `/handle` sem o @) são públicos.
// Aceita 3-30 chars [a-z0-9_-] opcionalmente prefixado por @ (e seu encode %40).
// Regex casa apenas com o pathname inteiro pra não conflitar com rotas conhecidas
// (e.g. `/login`, `/hoje`, `/catalogo`); a checagem é feita DEPOIS de
// PUBLIC_ROUTES e ANTES do redirect-to-login pra anon.
const HANDLE_ROUTE_REGEX = /^\/(@|%40)?[a-z0-9_-]{3,30}\/?$/;

function isHandleRoute(pathname: string): boolean {
  return HANDLE_ROUTE_REGEX.test(pathname);
}

// IndexNow key file no root: /<hex>.txt — usado pra Bing/Yandex validarem
// propriedade do dominio (precisa estar acessivel anon, sem redirect).
// Pattern bate com a rewrite em next.config.ts.
const INDEXNOW_KEY_FILE_REGEX = /^\/[A-Za-z0-9_-]{8,128}\.txt$/;

function isIndexNowKeyFile(pathname: string): boolean {
  return INDEXNOW_KEY_FILE_REGEX.test(pathname);
}

function isInternationalPublicRoute(pathname: string): boolean {
  return INTERNATIONAL_PUBLIC_PATHS.some((route) => pathMatchesSegment(pathname, route));
}

const ROLE_ROUTES: Record<string, string[]> = {
  patient: ["/hoje", "/nutricao", "/historico", "/suporte", "/treino", "/conta", "/consulta", "/consultas", "/agendar", "/plano-profissional", "/conquistas", "/progresso", "/meu-plano", "/onboarding", "/catalogo", "/criar", "/voce", "/especialistas"],
  doctor: ["/pacientes", "/agenda", "/medico", "/prescricoes", "/dashboard", "/alimentos", "/apex", "/ganhos", "/preferencias", "/signup-pro", "/pulse", "/twin", "/studio", "/marketplace"],
  admin: ["/saude", "/crm", "/financeiro", "/feedbacks", "/updates", "/configuracoes", "/reviews-reports", "/alerts"],
};

const HOME_BY_ROLE: Record<string, string> = {
  patient: "/hoje",
  doctor: "/dashboard",
  admin: "/saude",
};

/**
 * Confere se pathname corresponde ao route exato ou um filho (segment match).
 * `/agenda` deve casar com `/agenda` e `/agenda/123` mas NÃO com `/agendar`.
 * `pathname.startsWith(route)` puro fazia /agendar (patient) cair em /agenda (doctor).
 */
function pathMatchesSegment(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(route + "/");
}

function getStaticPublicLocale(pathname: string): Locale | null {
  return PORTUGUESE_PUBLIC_PAGE_ROUTES.some((route) =>
    route === "/" ? pathname === "/" : pathMatchesSegment(pathname, route),
  )
    ? DEFAULT_LOCALE
    : null;
}

function resolveRequestLocale(request: NextRequest) {
  return resolveLocalePreference({
    routeLocale: detectLocaleFromPathname(request.nextUrl.pathname),
    forcedLocale: getStaticPublicLocale(request.nextUrl.pathname),
    cookieLocale: request.cookies.get(LOCALE_COOKIE)?.value,
    cookieSource: request.cookies.get(LOCALE_SOURCE_COOKIE)?.value,
    country: readCountryFromHeaders(request.headers),
    acceptLanguage: request.headers.get("accept-language"),
  });
}

function nextWithLocale(request: NextRequest): NextResponse {
  const resolvedLocale = resolveRequestLocale(request);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(ROUTE_LOCALE_HEADER, resolvedLocale.locale);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

function getRequiredRole(pathname: string): string | null {
  for (const [role, paths] of Object.entries(ROLE_ROUTES)) {
    if (paths.some((p) => pathMatchesSegment(pathname, p))) return role;
  }
  return null;
}

function redirect(url: URL | string, request: NextRequest, applyCookies: (r: NextResponse) => NextResponse): NextResponse {
  const response = NextResponse.redirect(typeof url === "string" ? new URL(url, request.url) : url);
  return applyCookies(response);
}

const PREF_COOKIE_OPTS = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const }; // 1 ano

/**
 * Aplica cookies de preferência (locale, país, unidades).
 * - locale: geo-IP corrige cookies legados; escolha manual nova persiste
 * - país: via x-vercel-ip-country (geo-IP da Vercel)
 * - unidades: derivado do país (imperial p/ US/LR/MM, métrico no resto)
 * O cookie de país acompanha a geo atual; unidades só são preenchidas se vazias.
 */
function applyLocaleCookie(request: NextRequest, response: NextResponse): NextResponse {
  const country = readCountryFromHeaders(request.headers);
  const localePreference = resolveRequestLocale(request);

  if (localePreference.persist) {
    response.cookies.set(LOCALE_COOKIE, localePreference.locale, PREF_COOKIE_OPTS);
    if (localePreference.source !== "static") {
      response.cookies.set(LOCALE_SOURCE_COOKIE, localePreference.source, PREF_COOKIE_OPTS);
    }
  }

  if (country && request.cookies.get(COUNTRY_COOKIE)?.value !== country) {
    response.cookies.set(COUNTRY_COOKIE, country, PREF_COOKIE_OPTS);
  }

  if (!request.cookies.get(UNITS_COOKIE)?.value) {
    response.cookies.set(UNITS_COOKIE, countryToSystem(country), PREF_COOKIE_OPTS);
  }

  return response;
}

/**
 * Gera um UUID v4 (usa crypto.randomUUID quando disponível, fallback simples
 * caso contrário — o Edge runtime do Next.js já expõe globalThis.crypto).
 */
function uuidv4(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16),
  )
    .join("")
    .replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

/**
 * Aplica o cookie apx_session_id em rotas públicas do marketplace
 * (`/nutricionistas/*` e `/catalogo/*`) quando ainda não existe. Necessário
 * pra dedupe de views únicas e atribuição last-touch (Fase 4).
 */
function applySessionCookie(request: NextRequest, response: NextResponse): NextResponse {
  const pathname = request.nextUrl.pathname;
  const isPublicMarketplaceRoute =
    pathname.startsWith("/nutricionistas") || pathname.startsWith("/catalogo");
  if (!isPublicMarketplaceRoute) return response;
  const existing = request.cookies.get(SESSION_COOKIE)?.value;
  if (existing) return response;
  response.cookies.set(SESSION_COOKIE, uuidv4(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Apex Achievements 2.0: /progresso?tab=conquistas → /conquistas (301)
  // Conquistas saiu de /progresso pra rota dedicada na Fase 1. Links antigos
  // (CTAs do Apex coach, share cards externos, bookmarks) preservam SEO/UX
  // via redirect permanente. Roda antes de updateSession (não depende de auth).
  if (pathname === "/progresso" && request.nextUrl.searchParams.get("tab") === "conquistas") {
    return NextResponse.redirect(new URL("/conquistas", request.url), 301);
  }

  const isPublic =
    PUBLIC_ROUTES.some((r) => pathname.startsWith(r)) ||
    isInternationalPublicRoute(pathname) ||
    isIndexNowKeyFile(pathname);
  const { user, supabase, applyCookies: applyAuthCookies } = await updateSession(request);

  // Wrap applyCookies para também aplicar o locale cookie e o session id
  // (rotas públicas do marketplace) em todas as respostas.
  const applyCookies = (response: NextResponse) =>
    applySessionCookie(request, applyLocaleCookie(request, applyAuthCookies(response)));

  if (user && pathname.startsWith("/login")) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    // Profile inacessível por QUALQUER motivo (null sem erro = soft-delete
    // LGPD; ou erro técnico tipo RLS recursion 42P17): NÃO redireciona pra
    // HOME — a outra metade do middleware (linha ~110) bate de volta em
    // /login, gerando ERR_TOO_MANY_REDIRECTS. Deixa /login renderizar pra
    // o usuário poder logar com outra conta ou aguardar ops corrigir RLS.
    if (!profile) {
      if (profileError) {
        console.error("[proxy] login: profile lookup error — rendering /login to break redirect loop", { userId: user.id, code: profileError.code, message: profileError.message });
      }
      return applyCookies(nextWithLocale(request));
    }

    return redirect(HOME_BY_ROLE[profile.role] ?? "/hoje", request, applyCookies);
  }

  if (isPublic) return applyCookies(nextWithLocale(request));

  // Handle routes: público se não conflita com nenhuma rota role-protected.
  // getRequiredRole() já cobre todos os roots reservados (/hoje, /catalogo, etc.).
  if (isHandleRoute(pathname) && !getRequiredRole(pathname)) {
    return applyCookies(nextWithLocale(request));
  }

  // `/` é a landing pública: anon pode ver. Authed cai no page.tsx que
  // redireciona pra role-home. Qualquer outra rota nao-publica anon → /login.
  if (!user && pathname !== "/") return redirect("/login", request, applyCookies);
  if (!user) return applyCookies(nextWithLocale(request));

  // LGPD: profile soft-deleted (deleted_at != null) — RLS retorna 0 rows
  // pro próprio dono. Detectamos pela ausência do profile mesmo com user_id
  // válido e redirecionamos pra login com aviso (auth user também está banido).
  // Usa includeDeleted=true via query crua se a coluna existir; senão graciously.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  // Se a query falhou por erro técnico (coluna ausente, RLS quebrada),
  // log e deixa passar. Bloqueio se mantém apenas pro caso "profile null +
  // sem erro" (LGPD soft-delete legítimo).
  if (profileError) {
    console.error("[proxy] profile lookup error", { userId: user.id, code: profileError.code, message: profileError.message });
    // Continua o fluxo com role=patient default (defensive: não trava login)
  } else if (!profile) {
    // Sem profile visível mas user autenticado: provavelmente soft-deleted (LGPD).
    const url = new URL("/login", request.url);
    url.searchParams.set("deleted", "1");
    return redirect(url, request, applyCookies);
  }

  const role = profile?.role ?? "patient";

  if (pathname === "/") return redirect(HOME_BY_ROLE[role] ?? "/login", request, applyCookies);

  const requiredRole = getRequiredRole(pathname);
  if (requiredRole && role !== requiredRole && role !== "admin") {
    return redirect(HOME_BY_ROLE[role] ?? "/login", request, applyCookies);
  }

  // Rotas /gym/* — requerem admin OU uma row em gym_staff para o profile.
  // Exceção: /gym/claim/* é público (signup do dono via invite WhatsApp).
  if (pathname.startsWith("/gym")) {
    if (!pathname.startsWith("/gym/claim/")) {
      if (role !== "admin") {
        const { data: profileRow } = await supabase
          .from("profiles")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();
        if (profileRow?.id) {
          const { data: staffRow } = await supabase
            .from("gym_staff")
            .select("id")
            .eq("profile_id", profileRow.id)
            .limit(1)
            .maybeSingle();
          if (!staffRow) {
            return redirect(HOME_BY_ROLE[role] ?? "/login", request, applyCookies);
          }
        } else {
          return redirect(HOME_BY_ROLE[role] ?? "/login", request, applyCookies);
        }
      }
    }
  }

  if (role === "patient") {
    const isOnboardingPath = pathname.startsWith("/onboarding");
    const isOAuthCompletePath = pathname.startsWith("/oauth-complete");
    const isApiPath = pathname.startsWith("/api");
    const isCatalogPath = pathname.startsWith("/catalogo") || pathname.startsWith("/criar") || pathname.startsWith("/voce");
    const isGymPath = pathname.startsWith("/gym");

    if (!isApiPath && !isCatalogPath && !isGymPath && !isOAuthCompletePath) {
      const { data: profileRow } = await supabase.from("profiles").select("id").eq("user_id", user.id).single();
      if (profileRow?.id) {
        // Gym owners têm profile.role='patient' (role neutra) mas operam em /gym/*.
        // Detecta via gym_staff e redireciona pra home gym em vez de aplicar
        // o flow de onboarding patient.
        const { data: gymStaffRow } = await supabase
          .from("gym_staff")
          .select("id")
          .eq("profile_id", profileRow.id)
          .limit(1)
          .maybeSingle();
        if (gymStaffRow) {
          return redirect("/gym/membros", request, applyCookies);
        }

        const { data: patient } = await supabase
          .from("patients")
          .select("id, onboarding_completed_at, needs_master_selection, subscription_tier")
          .eq("profile_id", profileRow.id)
          .maybeSingle();

        // Loop infinito de onboarding (QA): reseta o patient quando volta pra rota
        // pos-onboarding e devolve pra /onboarding. Outras contas seguem fluxo normal.
        if (patient?.id && patient.onboarding_completed_at && !isOnboardingPath && ONBOARDING_LOOP_USER_IDS.has(user.id)) {
          await supabase.from("patients").update({
            onboarding_completed_at: null,
            nickname: null,
            sex: null,
            birth_date: null,
            height_cm: null,
            current_weight_kg: null,
            target_weight_kg: null,
            target_date: null,
            body_focus_regions: [],
            somatotype: null,
            activity_level: null,
            nutrition_goal: null,
            goal: null,
            dietary_restrictions: [],
          }).eq("id", patient.id);
          return redirect("/onboarding", request, applyCookies);
        }

        if (!patient && !isOnboardingPath) {
          return redirect("/onboarding", request, applyCookies);
        }
        if (patient && !patient.onboarding_completed_at && !isOnboardingPath) {
          return redirect("/onboarding", request, applyCookies);
        }
        if (patient?.onboarding_completed_at && isOnboardingPath) {
          return redirect("/hoje", request, applyCookies);
        }

        // Master pos-pagamento sem especialista atribuido: força wizard de selecao.
        // Antes ficava em (patient)/layout.tsx mas dependia de headers internos
        // x-invoke-path/next-url que mudaram no Next.js 16. Aqui temos pathname
        // direto via request.nextUrl. Skip /conta/escolher-especialista pra nao
        // criar loop.
        const MASTER_SELECTION_PATH = "/conta/escolher-especialista";
        if (
          patient?.subscription_tier === "master" &&
          patient?.needs_master_selection &&
          !pathname.startsWith(MASTER_SELECTION_PATH)
        ) {
          return redirect(MASTER_SELECTION_PATH, request, applyCookies);
        }
      }
    }
  }

  return applyCookies(nextWithLocale(request));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
