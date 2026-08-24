import type { SupabaseClient } from '@supabase/supabase-js';

export type ProfessionalCatalogKind =
  | 'recipe' | 'workout' | 'lesson' | 'short' | 'blog';

export interface NormalizedProfessionalPost {
  kind: ProfessionalCatalogKind;
  id: string;
  slug: string;
  title: string;
  cover: string | null;
  excerpt: string | undefined;
  published_at: string;
  doctor: {
    name: string;
    public_slug: string | null;
    avatar_url: string | null;
  };
}

export interface ListProfessionalCatalogOpts {
  limit: number;
  offset?: number;
}

interface ProfileEmbed {
  name: string | null;
  role: string | null;
  avatar_url: string | null;
}

interface ContentItemRow {
  id: string;
  kind: ProfessionalCatalogKind;
  title: string;
  slug: string;
  cover_url: string | null;
  published_at: string;
  creator_id: string;
  profiles: ProfileEmbed | ProfileEmbed[] | null;
}

interface DoctorBlogRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_url: string | null;
  published_at: string;
  doctor_id: string;
  doctors: {
    profile_id: string;
    public_slug: string | null;
    profiles: { name: string | null } | { name: string | null }[] | null;
  } | {
    profile_id: string;
    public_slug: string | null;
    profiles: { name: string | null } | { name: string | null }[] | null;
  }[] | null;
}

function pickOne<T>(value: T | T[] | null | undefined): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export async function listProfessionalCatalog(
  supabase: SupabaseClient,
  opts: ListProfessionalCatalogOpts,
): Promise<NormalizedProfessionalPost[]> {
  const limit = opts.limit;
  const offset = opts.offset ?? 0;
  const rangeFrom = offset;
  const rangeTo = offset + limit - 1;

  const itemsQuery = supabase
    .from('content_items')
    .select(`
      id, kind, title, slug, cover_url, published_at, creator_id,
      profiles!inner ( name, role, avatar_url )
    `)
    .eq('faixa', 'expert')
    .eq('status', 'published')
    .eq('profiles.role', 'doctor')
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .range(rangeFrom, rangeTo);

  const blogsQuery = supabase
    .from('doctor_blog_posts')
    .select(`
      id, slug, title, excerpt, cover_url, published_at, doctor_id,
      doctors!inner (
        profile_id, public_slug,
        profiles!inner ( name )
      )
    `)
    .eq('status', 'published')
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .range(rangeFrom, rangeTo);

  const [itemsRes, blogsRes] = await Promise.all([itemsQuery, blogsQuery]);

  const itemRows = (itemsRes.data ?? []) as ContentItemRow[];
  const blogRows = (blogsRes.data ?? []) as DoctorBlogRow[];

  // Bug 1 fix: popular public_slug via 2ª query (doctors.profile_id IN creator_ids)
  // pra recipes/workouts/lessons/shorts. Blog já tem public_slug do JOIN doctors.
  let publicSlugByProfileId = new Map<string, string | null>();
  const creatorProfileIds = Array.from(new Set(itemRows.map((r) => r.creator_id)));
  if (creatorProfileIds.length > 0) {
    const doctorsRes = await supabase
      .from('doctors')
      .select('profile_id, public_slug')
      .in('profile_id', creatorProfileIds);
    const doctorRows = (doctorsRes.data ?? []) as Array<{
      profile_id: string;
      public_slug: string | null;
    }>;
    publicSlugByProfileId = new Map(
      doctorRows.map((d) => [d.profile_id, d.public_slug]),
    );
  }

  const items: NormalizedProfessionalPost[] = itemRows.map((row) => {
    const profile = pickOne(row.profiles);
    return {
      kind: row.kind,
      id: row.id,
      slug: row.slug,
      title: row.title,
      cover: row.cover_url,
      excerpt: undefined,
      published_at: row.published_at,
      doctor: {
        name: profile?.name ?? 'Profissional',
        public_slug: publicSlugByProfileId.get(row.creator_id) ?? null,
        avatar_url: profile?.avatar_url ?? null,
      },
    };
  });

  const blogs: NormalizedProfessionalPost[] = blogRows.map((row) => {
    const doctor = pickOne(row.doctors);
    const profile = pickOne(doctor?.profiles ?? null);
    return {
      kind: 'blog',
      id: row.id,
      slug: row.slug,
      title: row.title,
      cover: row.cover_url,
      excerpt: row.excerpt ?? undefined,
      published_at: row.published_at,
      doctor: {
        name: profile?.name ?? 'Profissional',
        public_slug: doctor?.public_slug ?? null,
        avatar_url: null,
      },
    };
  });

  return [...items, ...blogs]
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
    .slice(0, limit);
}
