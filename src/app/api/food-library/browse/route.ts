import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireRoleApi } from "@/lib/auth/require";
import { getAllowedPrescriptionTabs } from "@/lib/doctor/prescription-access";
import { getCurrentDoctorTier, hasAtLeastTier } from "@/lib/tiers";
import { untyped, type UntypedSupabase } from "@/lib/supabase/untyped";

const FOOD_SELECT = "*";
const MAX_LIMIT = 200;
const DEFAULT_LIMIT = 120;

type SourceFilter = "all" | "mine" | "public";
type SortKey = "name" | "kcal_desc" | "kcal_asc" | "protein_desc" | "usage_desc" | "recent";
type QuickFilter = "high_protein" | "low_cal" | "high_fiber" | "low_sodium";
type FoodLibraryQuery = ReturnType<UntypedSupabase["from"]>;

const SORTS = new Set<SortKey>(["name", "kcal_desc", "kcal_asc", "protein_desc", "usage_desc", "recent"]);
const SOURCES = new Set<SourceFilter>(["all", "mine", "public"]);
const QUICK_FILTERS = new Set<QuickFilter>(["high_protein", "low_cal", "high_fiber", "low_sodium"]);
const CATEGORIES = ["Proteínas", "Carboidratos", "Gorduras", "Legumes", "Frutas", "Laticínios", "Bebidas", "Suplementos", "Refeição", "Outros"];

function intParam(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function numberParam(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = Number.parseFloat(value ?? "");
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function textParam(value: string | null, maxLength: number): string {
  return (value ?? "")
    .trim()
    .replace(/[,%()]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, maxLength);
}

export async function GET(request: Request) {
  const auth = await requireRoleApi(["doctor", "admin"]);
  if (!auth.ok) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });

  const supabase = await createClient();
  const { searchParams } = new URL(request.url);

  const limit = intParam(searchParams.get("limit"), DEFAULT_LIMIT, 1, MAX_LIMIT);
  const offset = intParam(searchParams.get("offset"), 0, 0, 100_000);
  const q = textParam(searchParams.get("q"), 80);
  const category = textParam(searchParams.get("category"), 60);
  const sourceRaw = searchParams.get("source") as SourceFilter | null;
  const sortRaw = searchParams.get("sort") as SortKey | null;
  const source: SourceFilter = sourceRaw && SOURCES.has(sourceRaw) ? sourceRaw : "all";
  const sort: SortKey = sortRaw && SORTS.has(sortRaw) ? sortRaw : "name";
  const includeUnverified = searchParams.get("show_review") === "true";
  const onlyFavorites = searchParams.get("favorites") === "true";
  const minProtein = numberParam(searchParams.get("min_protein"), 0, 0, 200);
  const maxFat = numberParam(searchParams.get("max_fat"), 80, 0, 200);
  const maxKcal = numberParam(searchParams.get("max_kcal"), 1200, 0, 2000);
  const favoriteIds = (searchParams.get("favorite_ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 500);
  const quickFilters = (searchParams.get("quick") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item): item is QuickFilter => QUICK_FILTERS.has(item as QuickFilter));

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, specialty")
    .eq("profile_id", auth.ctx.profile.id)
    .maybeSingle();

  if (!getAllowedPrescriptionTabs(doctor?.specialty ?? null).includes("nutrition")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const doctorId = doctor?.id ?? null;
  const tier = await getCurrentDoctorTier(supabase);
  const hasPro = hasAtLeastTier(tier, "pro");

  if (onlyFavorites && favoriteIds.length === 0) {
    return NextResponse.json({
      results: [],
      total: 0,
      offset,
      limit,
      facets: {
        total: 0,
        categoryCounts: Object.fromEntries(CATEGORIES.map((item) => [item, 0])),
        uncategorized: 0,
      },
    });
  }

  function applyBrowseFilters(query: FoodLibraryQuery, options: { includeCategory: boolean }) {
    if (!includeUnverified) query = query.eq("needs_review", false);

    if (source === "mine") {
      query = doctorId ? query.eq("doctor_id", doctorId) : query.eq("id", "__none__");
    } else if (source === "public") {
      query = query.eq("is_public", true);
      if (!hasPro) query = query.eq("required_tier", "free");
    } else if (!hasPro) {
      query = doctorId
        ? query.or(`and(is_public.eq.true,required_tier.eq.free),doctor_id.eq.${doctorId}`)
        : query.eq("is_public", true).eq("required_tier", "free");
    } else if (doctorId) {
      query = query.or(`is_public.eq.true,doctor_id.eq.${doctorId}`);
    } else {
      query = query.eq("is_public", true);
    }

    if (onlyFavorites) query = query.in("id", favoriteIds);
    if (options.includeCategory && category) query = query.eq("category", category);
    if (q.length >= 1) {
      const pattern = `%${q}%`;
      query = query.or(`name.ilike.${pattern},brand.ilike.${pattern},category.ilike.${pattern}`);
    }

    for (const quick of quickFilters) {
      if (quick === "high_protein") query = query.gte("protein_g", 15);
      if (quick === "low_cal") query = query.gt("calories", 0).lte("calories", 100);
      if (quick === "high_fiber") query = query.gte("fiber_g", 5);
      if (quick === "low_sodium") query = query.gte("sodium_mg", 0).lte("sodium_mg", 50);
    }

    if (minProtein > 0) query = query.gte("protein_g", minProtein);
    if (maxFat < 80) query = query.gte("fat_g", 0).lte("fat_g", maxFat);
    if (maxKcal < 1200) query = query.gt("calories", 0).lte("calories", maxKcal);

    return query;
  }

  let query = applyBrowseFilters(
    untyped(supabase)
      .from("food_library")
      .select(FOOD_SELECT, { count: "exact" }),
    { includeCategory: true },
  );

  if (sort === "kcal_desc") query = query.order("calories", { ascending: false, nullsFirst: false });
  else if (sort === "kcal_asc") query = query.order("calories", { ascending: true, nullsFirst: false });
  else if (sort === "protein_desc") query = query.order("protein_g", { ascending: false, nullsFirst: false });
  else if (sort === "recent") query = query.order("updated_at", { ascending: false });
  else query = query.order("name", { ascending: true });

  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;
  if (error) {
    console.error("food-library browse failed", error);
    return NextResponse.json({ error: "browse_failed" }, { status: 500 });
  }

  async function countFacet(categoryName?: string) {
    let facetQuery = applyBrowseFilters(
      untyped(supabase).from("food_library").select("id", { count: "exact", head: true }),
      { includeCategory: false },
    );

    if (categoryName) facetQuery = facetQuery.eq("category", categoryName);

    const { count: facetCount, error: facetError } = await facetQuery;
    if (facetError) {
      console.error("food-library facets failed", facetError);
      return 0;
    }

    return facetCount ?? 0;
  }

  let facets: { total: number; categoryCounts: Record<string, number>; uncategorized: number } | undefined;

  if (offset === 0) {
    const [facetTotal, ...categoryFacetValues] = await Promise.all([
      countFacet(),
      ...CATEGORIES.map((item) => countFacet(item)),
    ]);

    const categoryCounts = Object.fromEntries(
      CATEGORIES.map((item, index) => [item, categoryFacetValues[index] ?? 0]),
    );

    facets = {
      total: facetTotal,
      categoryCounts,
      uncategorized: Math.max(0, facetTotal - Object.values(categoryCounts).reduce((sum, value) => sum + value, 0)),
    };
  }

  return NextResponse.json({
    results: data ?? [],
    total: count ?? data?.length ?? 0,
    offset,
    limit,
    ...(facets ? { facets } : {}),
  });
}
