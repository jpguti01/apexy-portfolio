import { NextResponse } from "next/server";
import { getPlatformStats } from "@/lib/seo/platform-stats";

/**
 * Endpoint publico com stats da plataforma.
 *
 * URL: https://apexy.app/api/platform-stats
 *
 * Use cases:
 *  - Press: jornalistas/podcasts citam numeros sempre atualizados sem
 *    precisar pedir
 *  - Embed externo: parceiros podem mostrar "Apexy tem X profissionais"
 *  - Dashboards internos: monitoring leve sem precisar acessar Supabase
 *  - Automacao: scripts/agents podem consultar antes de gerar conteudo
 *
 * Caching: HTTP cache 1h (s-maxage=3600). Mesma frequencia que ISR das
 * paginas de marketing.
 *
 * CORS: aberto pra GET (publico). Sem auth.
 *
 * Formato:
 * {
 *   "stats": {
 *     "foodLibraryCount": 10000,
 *     "exerciseCount": 377,
 *     "verifiedDoctorsCount": 0,
 *     "blogPostCount": 3,
 *     "reviewCount": 0,
 *     "averageRating": null,
 *     "consultationsCount": 0
 *   },
 *   "updatedAt": "2026-05-27T17:00:00.000Z",
 *   "source": "https://apexy.app"
 * }
 */

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET() {
  const stats = await getPlatformStats();

  return NextResponse.json(
    {
      stats,
      updatedAt: new Date().toISOString(),
      source: "https://apexy.app",
      docs: "https://apexy.app/imprensa",
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
      },
    },
  );
}
