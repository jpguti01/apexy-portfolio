/**
 * Fonte única de verdade pra metricas da plataforma usadas em paginas
 * de marketing publicas (/imprensa, SEO landings, /sobre, etc) e
 * JSON-LD structured data (aggregateRating do SoftwareApplication).
 *
 * Por que existe:
 *  Antes desse arquivo, numeros tipo "10.000 alimentos", "377 exercicios"
 *  e "4.9 / 127 reviews" estavam hardcoded em multiplas paginas. Atualizar
 *  1 numero exigia caçar todos os arquivos. Pior: o aggregateRating fake
 *  no JSON-LD podia ser flagado pelo Google como "review spam".
 *
 *  Agora qualquer mudanca no banco reflete automaticamente em todas as
 *  paginas de marketing + JSON-LD so inclui dados quando sao reais.
 *
 * Como usar:
 *   const stats = await getPlatformStats();
 *   formatStat(stats.foodLibraryCount, "approximate") // "10k+"
 *
 * Caching:
 *  - React.cache() dedupe a query no mesmo request
 *  - Paginas que usam isso devem ter `export const revalidate = 3600`
 *    pra ISR atualizar a cada hora
 *
 * Fallback:
 *  Se a query falhar (DB down, RLS issue, etc), devolvemos STATS_FALLBACK
 *  com valores conservadores. Marketing nao quebra por causa de DB ruim.
 */

import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/server";
import { listBlogPosts } from "@/lib/blog";

export type PlatformStats = {
  /** Itens em food_library (apenas publicos, qualquer tier) */
  foodLibraryCount: number;
  /** Exercicios em exercise_library */
  exerciseCount: number;
  /** Profissionais verificados ativos no marketplace */
  verifiedDoctorsCount: number;
  /** Posts publicados em /blog (file-system) */
  blogPostCount: number;
  /** Numero real de reviews em doctor_reviews (todos profissionais) */
  reviewCount: number;
  /** Media real das avaliacoes (1-5). Null se nao ha reviews. */
  averageRating: number | null;
  /** Consultas confirmadas/realizadas — proxy de "tracao" */
  consultationsCount: number;
};

/**
 * Fallback usado quando o DB nao responde. Numeros conservadores
 * baseados no estado conhecido em 2026-05-27 — atualize ao expandir.
 *
 * IMPORTANTE: reviewCount=0 e averageRating=null no fallback garantem
 * que JSON-LD NAO inclua aggregateRating fake quando DB falha.
 */
export const STATS_FALLBACK: PlatformStats = {
  foodLibraryCount: 10000,
  exerciseCount: 377,
  verifiedDoctorsCount: 0,
  blogPostCount: 3,
  reviewCount: 0,
  averageRating: null,
  consultationsCount: 0,
};

export const getPlatformStats = cache(async (): Promise<PlatformStats> => {
  try {
    const sb = createAdminClient();

    // Queries em paralelo pra minimizar latencia
    const [foodRes, exerciseRes, doctorRes, reviewAggRes, apptRes] = await Promise.all([
      sb.from("food_library").select("*", { count: "exact", head: true }).eq("is_public", true),
      sb.from("exercise_library").select("*", { count: "exact", head: true }),
      sb.from("doctors_marketplace").select("*", { count: "exact", head: true }),
      // doctor_reviews usa coluna "stars" (1-5) e filtra status='published'
      sb.from("doctor_reviews").select("stars", { count: "exact" }).eq("status", "published"),
      sb.from("appointments").select("*", { count: "exact", head: true }).eq("status", "confirmed"),
    ]);

    // Agrega rating real das reviews
    let averageRating: number | null = null;
    const reviewCount = reviewAggRes.count ?? 0;
    const reviewRows = (reviewAggRes.data ?? []) as Array<{ stars: number }>;
    if (reviewCount > 0 && reviewRows.length > 0) {
      const sum = reviewRows.reduce((acc, r) => acc + r.stars, 0);
      averageRating = sum / reviewRows.length;
    }

    // Blog posts vem do filesystem (sincrono, sem latencia)
    const blogPostCount = listBlogPosts().length;

    return {
      foodLibraryCount: foodRes.count ?? STATS_FALLBACK.foodLibraryCount,
      exerciseCount: exerciseRes.count ?? STATS_FALLBACK.exerciseCount,
      verifiedDoctorsCount: doctorRes.count ?? STATS_FALLBACK.verifiedDoctorsCount,
      blogPostCount,
      reviewCount,
      averageRating,
      consultationsCount: apptRes.count ?? STATS_FALLBACK.consultationsCount,
    };
  } catch (err) {
    console.warn("[platform-stats] fallback usado:", err);
    return STATS_FALLBACK;
  }
});

/**
 * Formata numero pra exibicao publica.
 *
 *  - "approximate": "10k+", "377+", "1.5k+", "12k+" (marketing-style)
 *  - "full": "10.000", "377" (formato BR completo com separador de milhar)
 *  - "compact": "10k", "377", "1.5k" (sem o "+")
 */
export function formatStat(
  n: number,
  mode: "approximate" | "full" | "compact" = "approximate",
): string {
  if (mode === "full") return n.toLocaleString("pt-BR");

  if (mode === "compact") {
    if (n >= 1000) {
      const k = n / 1000;
      return k % 1 === 0 ? `${k}k` : `${k.toFixed(1)}k`;
    }
    return String(n);
  }

  // approximate (default)
  if (n >= 1000) {
    const k = n / 1000;
    const formatted = k % 1 === 0 ? `${k}` : k.toFixed(1);
    return `${formatted}k+`;
  }
  return `${n}+`;
}

/**
 * Returns review data formatted pro JSON-LD AggregateRating, OU null
 * se nao ha reviews reais. JSON-LD usa o ?? null pra omitir o campo
 * (evita "review spam" flag do Google quando platform e nova).
 */
export function getRealRatingForSchema(
  stats: PlatformStats,
): { ratingValue: string; reviewCount: number } | null {
  if (stats.reviewCount === 0 || stats.averageRating === null) return null;
  return {
    ratingValue: stats.averageRating.toFixed(1),
    reviewCount: stats.reviewCount,
  };
}
