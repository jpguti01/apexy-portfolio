import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getListedDoctorBySlug } from "@/lib/marketplace/queries";
import { listDoctorReviews, getDoctorReviewSummary, countDoctorReviews } from "@/lib/marketplace/reviews";
import { ReviewList } from "@/components/marketplace/review-list";
import { ReviewSummary } from "@/components/marketplace/review-summary";
import { ReviewsFilters } from "@/components/marketplace/reviews-filters";
import { parseSortOption, parseStarsFilter } from "@/lib/marketplace/review-filters-url";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

type Params = Promise<{ slug: string }>;
type Search = Promise<{ page?: string; sort?: string; stars?: string }>;

export default async function AvaliacoesPage({
  params, searchParams,
}: { params: Params; searchParams: Search }) {
  const { slug } = await params;
  const { page: pageStr, sort: sortRaw, stars: starsRaw } = await searchParams;
  const page = Math.max(1, Number(pageStr) || 1);
  const sort = parseSortOption(sortRaw);
  const starsFilter = parseStarsFilter(starsRaw);
  const offset = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  const doctor = await getListedDoctorBySlug(supabase, slug);
  if (!doctor) notFound();

  const [summary, reviews, filteredCount] = await Promise.all([
    getDoctorReviewSummary(supabase, doctor.id),
    listDoctorReviews(supabase, doctor.id, { sort, starsFilter, limit: PAGE_SIZE, offset }),
    countDoctorReviews(supabase, doctor.id, starsFilter),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const filterLabel = starsFilter.length > 0
    ? ` (filtrado por ${starsFilter.sort().reverse().map((n) => `${n}★`).join(", ")})`
    : "";

  function pageHref(p: number): string {
    const params = new URLSearchParams();
    if (sort !== "recent") params.set("sort", sort);
    if (starsFilter.length > 0) params.set("stars", starsFilter.sort().reverse().join(","));
    params.set("page", String(p));
    return `?${params.toString()}`;
  }

  return (
    <main className="min-h-screen bg-app-bg text-text-primary pb-20">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <Link href={`/nutricionistas/${slug}`} className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary">
          <ArrowLeft size={14} /> Voltar ao perfil
        </Link>
        <div>
          <h1 className="font-syne text-2xl font-extrabold">Avaliações de {doctor.profile_name}</h1>
          <p className="text-[10px] text-text-muted mt-1">
            Avaliações verificadas — todos os pacientes tiveram consulta realizada na Apexy.
          </p>
        </div>

        {summary && <ReviewSummary summary={summary} />}

        <ReviewsFilters currentSort={sort} currentStars={starsFilter} />

        <p className="text-xs text-text-muted">
          Mostrando {Math.min(reviews.length, PAGE_SIZE)} de {filteredCount}{filterLabel}
        </p>

        <ReviewList reviews={reviews} />

        {totalPages > 1 && (
          <nav className="flex items-center justify-center gap-3 pt-4">
            {page > 1 && (
              <Link href={pageHref(page - 1)} className="text-sm text-brand-primary underline">← Anterior</Link>
            )}
            <span className="text-xs text-text-muted">Página {page} de {totalPages}</span>
            {page < totalPages && (
              <Link href={pageHref(page + 1)} className="text-sm text-brand-primary underline">Próxima →</Link>
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
