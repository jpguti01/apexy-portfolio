import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type SortOption = "relevance" | "top_rated" | "newest" | "cheapest";

export type ListedDoctorsFilters = {
  /** Opcional pra suportar diretorio multi-especialidade. listListedDoctors antigo
   *  ainda exige especialidade — quem usa searchListedDoctors pode passar undefined. */
  specialty?: "nutricionista" | "personal_trainer" | "medico" | "psicologo" | "fisioterapeuta";
  city?: string;
  mode?: "online" | "presencial";
  q?: string;
  /** Tag slugs (de doctor_tags) — interseção: doctor precisa ter TODAS */
  tags?: string[];
  /** Preço primeira consulta — limite máximo em centavos */
  priceMaxCents?: number;
  /** Mínimo de anos de experiência */
  yearsMin?: number;
  /** Apex Rewards — apenas doctors com badge_top_nutri ativo */
  topNutriOnly?: boolean;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
};

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Tag normalizada da view doctors_marketplace (jsonb_agg → array). */
export type DoctorListedTag = {
  slug: string;
  label: string;
  emoji: string | null;
};

/** Shape achatado retornado pela view doctors_marketplace. */
export type DoctorListItem = {
  id: string;
  specialty: string | null;
  crn: string | null;
  public_slug: string;
  public_city: string | null;
  public_consultation_mode: "online" | "presencial" | "both";
  profile_name: string;
  profile_avatar_url: string | null;
  settings_bio: string | null;
  settings_photo_url: string | null;
  settings_cover_image_url: string | null;
  settings_tagline: string | null;
  settings_years_experience: number | null;
  settings_instagram_handle: string | null;
  settings_price_primeira_consulta: number | null;
  settings_price_retorno: number | null;
  settings_price_reagendamento: number | null;
  tags: DoctorListedTag[];
  /** M9 trust layer — nullable defensivo; view garante default 'unranked'. */
  trust_tier: "unranked" | "bronze" | "silver" | "gold" | null;
  /** M9 ranking — gold=3, silver=2, bronze=1, unranked=0. */
  tier_priority: number | null;
};

export type DoctorProfile = DoctorListItem & {
  settings_formation: string | null;
};

export type DoctorOwnerPreview = {
  doctor: DoctorProfile;
  visibility: {
    isOwnerPreview: true;
    isListedInMarketplace: boolean;
    verificationStatus: string | null;
  };
};

/** Normaliza filtros do marketplace para uma forma testavel sem chamar Supabase.
 *  Retorna apenas o que e aplicado server-side; a busca por nome (`q`) roda
 *  client-side em listListedDoctors apos o limit, intencionalmente.
 *  A view doctors_marketplace ja filtra is_listed_in_marketplace e public_slug not null. */
export function normalizeListFilters(f: ListedDoctorsFilters) {
  const modeIn =
    f.mode === "online" ? ["online", "both"]
    : f.mode === "presencial" ? ["presencial", "both"]
    : null;
  return {
    specialty: f.specialty,
    public_city: f.city ?? null,
    public_consultation_mode_in: modeIn,
  };
}

// Manter colunas em sincronia com supabase/migrations/20260429_002_doctor_rich_profile.sql
// + 20260507_005_doctors_marketplace_trust_tier.sql (trust_tier + tier_priority).
const SELECT_LIST =
  "id, specialty, crn, public_slug, public_city, public_consultation_mode, " +
  "profile_name, profile_avatar_url, " +
  "settings_bio, settings_photo_url, settings_cover_image_url, settings_tagline, " +
  "settings_years_experience, settings_instagram_handle, " +
  "settings_price_primeira_consulta, settings_price_retorno, settings_price_reagendamento, " +
  "tags, trust_tier, tier_priority";

const SELECT_PROFILE = SELECT_LIST + ", settings_formation";

export async function listListedDoctors(
  supabase: SupabaseClient<Database>,
  filters: ListedDoctorsFilters,
): Promise<DoctorListItem[]> {
  // doctors_marketplace e uma view criada em 20260426_005_marketplace_view_secure.sql.
  // Nao esta nos tipos gerados (cast em from), mas as colunas sao estaveis.
  let q = supabase
    .from("doctors_marketplace" as never)
    .select(SELECT_LIST)
    .eq("specialty", filters.specialty ?? "nutricionista")
    .limit(60);

  if (filters.city) q = q.eq("public_city", filters.city);
  if (filters.mode === "online") q = q.in("public_consultation_mode", ["online", "both"]);
  if (filters.mode === "presencial") q = q.in("public_consultation_mode", ["presencial", "both"]);

  const { data, error } = await q;
  if (error) throw error;

  let rows = (data ?? []) as unknown as DoctorListItem[];

  if (filters.q) {
    const needle = filters.q.toLowerCase();
    rows = rows.filter((r) => r.profile_name?.toLowerCase().includes(needle));
  }
  return rows;
}

/** Busca paginada com sort/filtros expandidos. View doctors_marketplace nao esta
 *  nos tipos gerados — usa cast `as never` igual listListedDoctors. */
export async function searchListedDoctors(
  supabase: SupabaseClient<Database>,
  filters: ListedDoctorsFilters,
): Promise<PaginatedResult<DoctorListItem>> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let q = supabase
    .from("doctors_marketplace" as never)
    .select(SELECT_LIST, { count: "exact" });

  if (filters.specialty) q = q.eq("specialty", filters.specialty);
  if (filters.city) q = q.eq("public_city", filters.city);
  if (filters.mode === "online") q = q.in("public_consultation_mode", ["online", "both"]);
  if (filters.mode === "presencial") q = q.in("public_consultation_mode", ["presencial", "both"]);
  if (filters.priceMaxCents != null) {
    q = q.lte("settings_price_primeira_consulta", filters.priceMaxCents);
  }
  if (filters.yearsMin != null) {
    q = q.gte("settings_years_experience", filters.yearsMin);
  }
  if (filters.q) {
    // ILIKE em nome ou tagline (server-side; antes era pos-filtro no listListedDoctors)
    const needle = filters.q.replace(/[%,]/g, "");
    q = q.or(`profile_name.ilike.%${needle}%,settings_tagline.ilike.%${needle}%`);
  }

  // Apex Rewards — filtro Top Nutri: só doctors com badge_top_nutri active.
  // Resolve IDs via JOIN-by-IN porque view doctors_marketplace não tem essa coluna.
  if (filters.topNutriOnly) {
    const { data: topNutriIds } = await supabase
      .from("doctor_rewards_redemptions")
      .select("doctor_id")
      .eq("reward", "badge_top_nutri")
      .eq("status", "active");
    const ids = (topNutriIds ?? []).map((r) => r.doctor_id as string);
    if (ids.length === 0) {
      // Sem nenhum doctor com badge: retorna early com vazio
      return { items: [], total: 0, page, pageSize, totalPages: 1 };
    }
    q = q.in("id", ids);
  }

  // M9 Task 21: tier_priority sempre primeiro (gold > silver > bronze > unranked).
  // Os critérios abaixo viram tiebreakers dentro de cada tier.
  q = q.order("tier_priority", { ascending: false, nullsFirst: false });

  switch (filters.sort) {
    case "top_rated":
      // Sem rating real ainda — proxy: years_experience desc
      q = q.order("settings_years_experience", { ascending: false, nullsFirst: false });
      break;
    case "newest":
      // Proxy: id mais alto = mais novo (UUIDs não garantem isso, mas é o que temos sem coluna created_at na view)
      q = q.order("id", { ascending: false });
      break;
    case "cheapest":
      q = q.order("settings_price_primeira_consulta", { ascending: true, nullsFirst: false });
      break;
    case "relevance":
    default:
      // Relevancia: tem foto > tem bio > anos exp
      q = q
        .order("settings_photo_url", { ascending: false, nullsFirst: false })
        .order("settings_bio", { ascending: false, nullsFirst: false })
        .order("settings_years_experience", { ascending: false, nullsFirst: false });
      break;
  }

  q = q.range(from, to);

  const { data, count, error } = await q;
  if (error) throw error;

  let items = (data ?? []) as unknown as DoctorListItem[];

  // Tags: post-filtro client-side (intersecao). Aceitavel pra volume baixo do MVP.
  if (filters.tags && filters.tags.length > 0) {
    const required = filters.tags;
    items = items.filter((d) =>
      required.every((t) => (d.tags ?? []).some((dt) => dt.slug === t)),
    );
  }

  // Apex Rewards — boost no marketplace pra doctors com `marketplace_boost_7d`
  // ativo. Move pro topo dentro do mesmo tier_priority (preserva hierarquia
  // gold/silver/bronze). Best-effort: falhar a query é tolerável.
  items = await applyMarketplaceBoost(supabase, items);

  const total = count ?? items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return { items, total, page, pageSize, totalPages };
}

/** Top N cidades com mais doctors listados. Pra autocomplete de filtro. */
export async function listPopularCities(
  supabase: SupabaseClient<Database>,
  limit = 20,
): Promise<string[]> {
  const { data, error } = await supabase
    .from("doctors_marketplace" as never)
    .select("public_city")
    .not("public_city", "is", null)
    .limit(200);
  if (error) throw error;

  const counts = new Map<string, number>();
  for (const row of (data ?? []) as Array<{ public_city: string | null }>) {
    const c = row.public_city;
    if (!c) continue;
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([city]) => city);
}

export async function getListedDoctorBySlug(
  supabase: SupabaseClient<Database>,
  slug: string,
): Promise<DoctorProfile | null> {
  const { data, error } = await supabase
    .from("doctors_marketplace" as never)
    .select(SELECT_PROFILE)
    .eq("public_slug", slug)
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as DoctorProfile) ?? null;
}

export async function getOwnerPreviewDoctorBySlug(
  supabase: SupabaseClient<Database>,
  admin: SupabaseClient<Database>,
  slug: string,
): Promise<DoctorOwnerPreview | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: viewerProfile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!viewerProfile) return null;

  const { data: doctorRow, error: doctorError } = await admin
    .from("doctors")
    .select("id, profile_id, specialty, crn, public_slug, public_city, public_consultation_mode, is_listed_in_marketplace, trust_tier")
    .eq("public_slug", slug)
    .maybeSingle();
  if (doctorError || !doctorRow?.id) return null;

  const isOwner = viewerProfile.role === "admin" || viewerProfile.id === doctorRow.profile_id;
  if (!isOwner) return null;

  const [{ data: profileRow }, { data: settingsRow }, { data: credentialRow }, { data: tagRows }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("name, avatar_url, deleted_at")
        .eq("id", doctorRow.profile_id)
        .maybeSingle(),
      admin
        .from("doctor_settings")
        .select(
          "bio, formation, photo_url, cover_image_url, tagline, years_experience, instagram_handle, price_primeira_consulta, price_retorno, price_reagendamento",
        )
        .eq("doctor_id", doctorRow.id)
        .maybeSingle(),
      admin
        .from("professional_credentials")
        .select("verification_status")
        .eq("doctor_id", doctorRow.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("doctor_tags")
        .select("tag:specialty_tags(slug, label, emoji, sort_order)")
        .eq("doctor_id", doctorRow.id),
    ]);

  if (!profileRow || profileRow.deleted_at) return null;

  type TagJoinRow = {
    tag:
      | { slug: string; label: string; emoji: string | null; sort_order: number | null }
      | { slug: string; label: string; emoji: string | null; sort_order: number | null }[]
      | null;
  };

  const tags = ((tagRows ?? []) as unknown as TagJoinRow[])
    .map((row) => (Array.isArray(row.tag) ? row.tag[0] : row.tag))
    .filter((tag): tag is { slug: string; label: string; emoji: string | null; sort_order: number | null } => !!tag)
    .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999))
    .map(({ slug, label, emoji }) => ({ slug, label, emoji }));

  const consultationMode =
    doctorRow.public_consultation_mode === "online" ||
    doctorRow.public_consultation_mode === "presencial" ||
    doctorRow.public_consultation_mode === "both"
      ? doctorRow.public_consultation_mode
      : "online";

  return {
    doctor: {
      id: doctorRow.id,
      specialty: doctorRow.specialty,
      crn: doctorRow.crn,
      public_slug: doctorRow.public_slug ?? slug,
      public_city: doctorRow.public_city,
      public_consultation_mode: consultationMode,
      profile_name: profileRow.name,
      profile_avatar_url: profileRow.avatar_url,
      settings_bio: settingsRow?.bio ?? null,
      settings_formation: settingsRow?.formation ?? null,
      settings_photo_url: settingsRow?.photo_url ?? null,
      settings_cover_image_url: settingsRow?.cover_image_url ?? null,
      settings_tagline: settingsRow?.tagline ?? null,
      settings_years_experience: settingsRow?.years_experience ?? null,
      settings_instagram_handle: settingsRow?.instagram_handle ?? null,
      settings_price_primeira_consulta: settingsRow?.price_primeira_consulta ?? null,
      settings_price_retorno: settingsRow?.price_retorno ?? null,
      settings_price_reagendamento: settingsRow?.price_reagendamento ?? null,
      tags,
      trust_tier: (doctorRow.trust_tier as DoctorProfile["trust_tier"]) ?? "unranked",
      tier_priority:
        doctorRow.trust_tier === "gold" ? 3
        : doctorRow.trust_tier === "silver" ? 2
        : doctorRow.trust_tier === "bronze" ? 1
        : 0,
    },
    visibility: {
      isOwnerPreview: true,
      isListedInMarketplace: doctorRow.is_listed_in_marketplace,
      verificationStatus: credentialRow?.verification_status ?? null,
    },
  };
}

export type PublicSlot = { id: string; date: string; time: string; duration_min: number };

export async function listPublicSlots(
  supabase: SupabaseClient<Database>,
  doctorId: string,
): Promise<PublicSlot[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("available_slots")
    .select("id, date, time, duration_min")
    .eq("doctor_id", doctorId)
    .eq("is_available", true)
    .gte("date", today)
    .order("date", { ascending: true })
    .order("time", { ascending: true })
    .limit(80);
  if (error) throw error;
  return (data ?? []) as PublicSlot[];
}

/**
 * Apex Rewards — aplica boost de marketplace.
 * Move doctors com redemption ativa de `marketplace_boost_7d` pro topo,
 * preservando ordem dentro do mesmo tier_priority.
 *
 * Best-effort: falhar a query (ex: programa desligado) retorna items inalterados.
 */
async function applyMarketplaceBoost<T extends { id: string }>(
  supabase: SupabaseClient<Database>,
  items: T[],
): Promise<T[]> {
  if (items.length === 0) return items;

  try {
    const ids = items.map((d) => d.id);
    const nowIso = new Date().toISOString();
    const { data: boosts } = await supabase
      .from("doctor_rewards_redemptions")
      .select("doctor_id")
      .eq("reward", "marketplace_boost_7d")
      .eq("status", "active")
      .in("doctor_id", ids)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`);

    if (!boosts || boosts.length === 0) return items;

    const boostedSet = new Set(boosts.map((b) => b.doctor_id as string));
    // Stable partition: boosted primeiro, não-boosted depois.
    const boosted: T[] = [];
    const others: T[] = [];
    for (const item of items) {
      if (boostedSet.has(item.id)) boosted.push(item);
      else others.push(item);
    }
    return [...boosted, ...others];
  } catch {
    return items;
  }
}
