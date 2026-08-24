/**
 * Constantes globais de SEO. Source-of-truth pra evitar drift entre
 * metadata API, JSON-LD, sitemap e robots.
 *
 * Pra trocar de dominio: muda NEXT_PUBLIC_SITE_URL no Vercel (production +
 * preview) e propaga aqui automaticamente.
 */

// .trim() remove \n/\r/spaces invisíveis que vazam quando alguém cola valor
// com newline na env var da Vercel (acontece com facilidade). O .replace
// remove barras finais. Sem isso, URLs no JSON-LD / sitemap saem como
// "https://apexy.app\n/foo" e quebram o XML — Google rejeita o sitemap.
const FALLBACK_SITE_URL = "https://apexy.app";

function normalizeSiteUrl(value: string | undefined): string {
  const candidate = value?.trim().replace(/\/+$/, "");
  if (!candidate) return FALLBACK_SITE_URL;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return FALLBACK_SITE_URL;
    return url.toString().replace(/\/+$/, "");
  } catch {
    return FALLBACK_SITE_URL;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const SITE_NAME = "Apexy Performance";
export const SITE_LEGAL_NAME = "Apexy Tecnologia em Saúde";
export const SITE_LOCALE = "pt_BR";
export const SITE_LANG = "pt-BR";

export const SITE_DESCRIPTION =
  "Plataforma de saúde, treino e nutrição conectando pacientes a nutricionistas, personal trainers e médicos verificados. Agendamento, plano alimentar, treino guiado, check-in diário e IA copiloto — em um único app.";

export const SITE_TAGLINE = "Saúde, treino e nutrição em um só lugar";

// Handles oficiais. Pra Google confirmar que essas contas pertencem à Apexy
// e linkar no Knowledge Panel, as URLs viram Organization.sameAs no JSON-LD.
// SO incluir aqui contas que existem de verdade — URL morta confunde
// Google e enfraquece o trust signal.
//
// Twitter/X intencionalmente AUSENTE: Apexy nao tem conta criada e o ROI
// pra audiencia BR de saude e baixo. Adicionar quando/se a conta existir.
export const SOCIAL = {
  instagram: "https://instagram.com/apexyperformance",
  linkedin: "https://linkedin.com/company/apexyperformance",
  tiktok: "https://www.tiktok.com/@apexyperformance",
} as const;

export const SUPPORT = {
  whatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "5500000000000",
  email: "ola@apexy.app",
} as const;

export const SEO_VERIFICATION = {
  google: process.env.GOOGLE_SITE_VERIFICATION ?? undefined,
  bing: process.env.BING_SITE_VERIFICATION ?? undefined,
  yandex: process.env.YANDEX_SITE_VERIFICATION ?? undefined,
} as const;

export function absoluteUrl(path: string): string {
  if (!path) return SITE_URL;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
