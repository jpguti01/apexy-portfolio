import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  searchListedDoctors,
  type SortOption,
  type ListedDoctorsFilters,
} from "@/lib/marketplace/queries";
import type { Tier } from "@/lib/trust/types";
import { DoctorCard } from "./_components/doctor-card";
import { ListFilters } from "./_components/list-filters";
import { SortDropdown } from "./_components/sort-dropdown";
import { Pagination } from "./_components/pagination";
import { EmptyState } from "./_components/empty-state";
import { AttributionMarker } from "./_components/attribution-marker";
import { JsonLd } from "@/components/seo/json-ld";
import { collectionPageSchema, breadcrumbsSchema, schemaGraph } from "@/lib/seo/json-ld";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export const dynamic = "force-dynamic";

const VALID_SPECIALTIES = [
  "nutricionista",
  "personal_trainer",
  "medico",
  "psicologo",
  "fisioterapeuta",
] as const;
const VALID_SORTS: readonly SortOption[] = ["relevance", "top_rated", "newest", "cheapest"];

type Specialty = (typeof VALID_SPECIALTIES)[number];

const SPECIALTY_LABELS: Record<Specialty, string> = {
  nutricionista: "nutricionistas",
  personal_trainer: "personal trainers",
  medico: "médicos",
  psicologo: "psicólogos",
  fisioterapeuta: "fisioterapeutas",
};

type SearchParams = Promise<{
  q?: string;
  city?: string;
  mode?: "online" | "presencial";
  especialidade?: string;
  sort?: string;
  priceMax?: string;
  yearsMin?: string;
  topNutri?: string;
  page?: string;
}>;

function parseFilters(sp: Awaited<SearchParams>): ListedDoctorsFilters {
  const specialty = (VALID_SPECIALTIES as readonly string[]).includes(sp.especialidade ?? "")
    ? (sp.especialidade as Specialty)
    : undefined;
  const sort = (VALID_SORTS as readonly string[]).includes(sp.sort ?? "")
    ? (sp.sort as SortOption)
    : undefined;
  const priceMaxRaw = sp.priceMax ? parseInt(sp.priceMax, 10) : NaN;
  const yearsMinRaw = sp.yearsMin ? parseInt(sp.yearsMin, 10) : NaN;
  const pageRaw = sp.page ? parseInt(sp.page, 10) : 1;
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  return {
    specialty,
    city: sp.city,
    mode: sp.mode,
    q: sp.q,
    priceMaxCents:
      Number.isFinite(priceMaxRaw) && priceMaxRaw > 0 ? priceMaxRaw * 100 : undefined,
    yearsMin: Number.isFinite(yearsMinRaw) && yearsMinRaw >= 0 ? yearsMinRaw : undefined,
    topNutriOnly: sp.topNutri === "1",
    sort,
    page,
    pageSize: 12,
  };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const specialty = (VALID_SPECIALTIES as readonly string[]).includes(sp.especialidade ?? "")
    ? (sp.especialidade as Specialty)
    : null;
  const city = sp.city;

  const specialtyLabel = specialty ? SPECIALTY_LABELS[specialty] : "profissionais";
  const titleParts = [`Encontre ${specialtyLabel}`];
  if (city) titleParts.push(`em ${city}`);
  titleParts.push("| Apexy");

  const desc = `Marketplace de ${specialtyLabel} verificados${
    city ? ` em ${city}` : ""
  }. Agendamento direto, pagamento via Pix. Avaliações reais de pacientes reais.`;

  const canonical = specialty
    ? `/nutricionistas?especialidade=${specialty}`
    : "/nutricionistas";

  return {
    title: titleParts.join(" "),
    description: desc,
    alternates: { canonical },
    openGraph: {
      title: titleParts.join(" "),
      description: desc,
      url: canonical,
      type: "website",
    },
  };
}

export default async function NutricionistasPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const supabase = await createClient();
  const result = await searchListedDoctors(supabase, filters);

  // trust_tier vem direto da view doctors_marketplace (migration 005).

  const headerTitle = filters.specialty
    ? `Encontre ${SPECIALTY_LABELS[filters.specialty]}`
    : "Encontre profissionais";

  const hasFilters = !!(
    filters.specialty ||
    filters.city ||
    filters.mode ||
    filters.q ||
    filters.priceMaxCents ||
    filters.yearsMin
  );

  const specialtyLabelForSchema = filters.specialty
    ? SPECIALTY_LABELS[filters.specialty]
    : "profissionais";
  const urlForSchema = filters.specialty
    ? `/nutricionistas?especialidade=${filters.specialty}`
    : "/nutricionistas";

  return (
    <div data-design="2.0" className="min-h-screen bg-app-bg text-text-primary font-body antialiased">
      <JsonLd
        data={schemaGraph([
          collectionPageSchema({
            title: `${headerTitle} | Apexy`,
            description: `Marketplace de ${specialtyLabelForSchema} verificados. Agendamento direto, pagamento via Pix.`,
            url: urlForSchema,
            itemCount: result.total,
          }),
          breadcrumbsSchema([
            { name: "Início", url: "/" },
            { name: "Profissionais", url: "/nutricionistas" },
            ...(filters.specialty
              ? [{ name: specialtyLabelForSchema, url: urlForSchema }]
              : []),
          ]),
        ])}
      />
      <SiteHeader active="profissionais" />
      <AttributionMarker />
      <main className="max-w-5xl mx-auto px-4 pt-32 pb-16">
        <header className="mb-6">
          <h1 className="text-3xl font-bold">{headerTitle}</h1>
          <p className="text-text-muted mt-2">
            Profissionais verificados, agendamento direto, pagamento via Pix.
          </p>
        </header>

        <Suspense fallback={null}>
          <ListFilters />
        </Suspense>

        {result.items.length > 0 && (
          <div className="flex items-center justify-between mb-4 text-xs">
            <span className="text-text-muted">
              {result.total} {result.total === 1 ? "profissional" : "profissionais"}
            </span>
            <Suspense fallback={null}>
              <SortDropdown />
            </Suspense>
          </div>
        )}

        {result.items.length === 0 ? (
          <EmptyState hasFilters={hasFilters} resetHref="/nutricionistas" />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {result.items.map((d) => (
                <DoctorCard key={d.id} doctor={d} trustTier={(d.trust_tier as Tier) ?? 'unranked'} />
              ))}
            </div>
            <Suspense fallback={null}>
              <Pagination page={result.page} totalPages={result.totalPages} />
            </Suspense>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
