import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

/**
 * Politica de crawling.
 *
 * Disallow cobre:
 *  - APIs internas (/api/*)
 *  - Rotas autenticadas de cada role (paciente/doctor/admin/gym)
 *  - Pagina admin completa
 *  - Pagamento (paginas com query secreta)
 *  - Claim flows (tokens em URL)
 *  - Dev/showcase (404 em prod mas evita waste de crawl budget)
 *
 * Allow explicito para Googlebot-Image em /icons e /og pra Image Search.
 */
export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL;
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/icons/", "/splash/", "/brand/"],
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard",
          "/hoje",
          "/nutricao",
          "/treino/",
          "/historico",
          "/suporte",
          "/conta/",
          "/configuracoes/",
          "/preferencias/",
          "/conquistas/",
          "/consultas",
          "/pacientes",
          "/agenda",
          "/prescricoes",
          "/alimentos",
          "/saude",
          "/financeiro",
          "/crm",
          "/loja-agentes",
          "/rewards/",
          "/plano-profissional",
          "/gym/",
          "/membros",
          "/apex",
          "/dev/",
          "/pagar/",
          "/login",
          "/onboarding",
          "/wizard",
        ],
      },
      {
        userAgent: "Googlebot-Image",
        allow: ["/icons/", "/splash/", "/brand/", "/og/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
