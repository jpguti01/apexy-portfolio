import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { getPublicVideoUrl } from '@/lib/marketplace/videos';

type DB = SupabaseClient<Database>;

export interface MarketplaceVideoFeedItem {
  id: string;
  slug: string;
  kind: 'lesson' | 'short';
  title: string;
  description: string | null;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  publishedAt: string | null;
  durationSeconds: number | null;
  viewCount: number;
  creator: {
    profileId: string | null;
    name: string;
    avatarUrl: string | null;
    role: string | null;
    publicSlug: string | null;
    specialty: string | null;
  };
  tags: Array<{ slug: string; label: string }>;
  counts: {
    likes: number;
    comments: number;
    saves: number;
    shares: number;
  };
  viewer: {
    liked: boolean;
    saved: boolean;
  };
}

export interface ListMarketplaceVideoFeedOptions {
  limit?: number;
  viewerProfileId?: string | null;
  creatorProfileId?: string | null;
}

type ProfileEmbed = {
  id: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
};

type VideoDetailsRow = {
  storage_path: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
};

type VideoDetailsEmbed = VideoDetailsRow | VideoDetailsRow[] | null;

type VideoContentRow = {
  id: string;
  slug: string;
  kind: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  video_url: string | null;
  video_poster_url: string | null;
  published_at: string | null;
  duration_s: number | null;
  view_count: number;
  creator_id: string | null;
  creator: ProfileEmbed | ProfileEmbed[] | null;
  video: VideoDetailsEmbed;
};

type DoctorPublicRow = {
  profile_id: string;
  public_slug: string | null;
  specialty: string | null;
};

type TagRow = {
  content_id: string;
  tag: { slug: string; label: string } | Array<{ slug: string; label: string }> | null;
};

type InteractionRow = {
  content_id: string;
  kind: string;
  user_id?: string;
};

type CommentCountRow = {
  content_id: string;
};

function pickOne<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function clampLimit(limit: number | undefined): number {
  if (!limit || limit < 1) return 12;
  return Math.min(Math.floor(limit), 40);
}

export async function listMarketplaceVideoFeed(
  sb: DB,
  opts: ListMarketplaceVideoFeedOptions = {},
): Promise<MarketplaceVideoFeedItem[]> {
  const limit = clampLimit(opts.limit);

  let query = sb
    .from('content_items')
    .select(`
      id, slug, kind, title, description, cover_url, video_url, video_poster_url,
      published_at, duration_s, view_count, creator_id,
      creator:profiles!content_items_creator_id_fkey(id, name, avatar_url, role),
      video:content_video_details(storage_path, thumbnail_url, duration_seconds)
    `)
    .eq('status', 'published')
    .in('kind', ['lesson', 'short'])
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false })
    .limit(limit);

  if (opts.creatorProfileId) {
    query = query.eq('creator_id', opts.creatorProfileId);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = ((data ?? []) as unknown as VideoContentRow[])
    .filter((row) => row.kind === 'lesson' || row.kind === 'short');
  const ids = rows.map((row) => row.id);
  const creatorIds = Array.from(new Set(rows.map((row) => row.creator_id).filter(Boolean))) as string[];

  const [tagsRes, interactionsRes, commentsRes, doctorsRes, viewerRes] = await Promise.all([
    ids.length
      ? sb
          .from('content_item_tags')
          .select('content_id, tag:content_tags(slug, label)')
          .in('content_id', ids)
      : Promise.resolve({ data: [] }),
    ids.length
      ? sb
          .from('content_interactions')
          .select('content_id, kind')
          .in('content_id', ids)
          .in('kind', ['like', 'save', 'share_external'])
      : Promise.resolve({ data: [] }),
    ids.length
      ? sb
          .from('content_comments')
          .select('content_id')
          .in('content_id', ids)
          .is('hidden_at', null)
      : Promise.resolve({ data: [] }),
    creatorIds.length
      ? sb
          .from('doctors')
          .select('profile_id, public_slug, specialty')
          .in('profile_id', creatorIds)
      : Promise.resolve({ data: [] }),
    ids.length && opts.viewerProfileId
      ? sb
          .from('content_interactions')
          .select('content_id, kind, user_id')
          .eq('user_id', opts.viewerProfileId)
          .in('content_id', ids)
          .in('kind', ['like', 'save'])
      : Promise.resolve({ data: [] }),
  ]);

  const tagsByContent = new Map<string, Array<{ slug: string; label: string }>>();
  for (const row of (tagsRes.data ?? []) as unknown as TagRow[]) {
    const tag = pickOne(row.tag);
    if (!tag) continue;
    const list = tagsByContent.get(row.content_id) ?? [];
    list.push(tag);
    tagsByContent.set(row.content_id, list);
  }

  const countsByContent = new Map<string, MarketplaceVideoFeedItem['counts']>();
  for (const id of ids) {
    countsByContent.set(id, { likes: 0, comments: 0, saves: 0, shares: 0 });
  }
  for (const row of (interactionsRes.data ?? []) as InteractionRow[]) {
    const counts = countsByContent.get(row.content_id);
    if (!counts) continue;
    if (row.kind === 'like') counts.likes += 1;
    if (row.kind === 'save') counts.saves += 1;
    if (row.kind === 'share_external') counts.shares += 1;
  }
  for (const row of (commentsRes.data ?? []) as CommentCountRow[]) {
    const counts = countsByContent.get(row.content_id);
    if (counts) counts.comments += 1;
  }

  const doctorByProfileId = new Map<string, DoctorPublicRow>();
  for (const doctor of (doctorsRes.data ?? []) as DoctorPublicRow[]) {
    doctorByProfileId.set(doctor.profile_id, doctor);
  }

  const viewerInteractions = new Map<string, { liked: boolean; saved: boolean }>();
  for (const row of (viewerRes.data ?? []) as InteractionRow[]) {
    const state = viewerInteractions.get(row.content_id) ?? { liked: false, saved: false };
    if (row.kind === 'like') state.liked = true;
    if (row.kind === 'save') state.saved = true;
    viewerInteractions.set(row.content_id, state);
  }

  return rows.map((row) => {
    const creator = pickOne(row.creator);
    const video = pickOne(row.video);
    const doctor = row.creator_id ? doctorByProfileId.get(row.creator_id) : undefined;
    const videoUrl = row.video_url ?? (video?.storage_path ? getPublicVideoUrl(sb, video.storage_path) : null);

    return {
      id: row.id,
      slug: row.slug,
      kind: row.kind as 'lesson' | 'short',
      title: row.title,
      description: row.description,
      videoUrl,
      thumbnailUrl: video?.thumbnail_url ?? row.video_poster_url ?? row.cover_url,
      publishedAt: row.published_at,
      durationSeconds: video?.duration_seconds ?? row.duration_s,
      viewCount: row.view_count,
      creator: {
        profileId: row.creator_id,
        name: creator?.name ?? 'Profissional',
        avatarUrl: creator?.avatar_url ?? null,
        role: creator?.role ?? null,
        publicSlug: doctor?.public_slug ?? null,
        specialty: doctor?.specialty ?? null,
      },
      tags: tagsByContent.get(row.id) ?? [],
      counts: countsByContent.get(row.id) ?? { likes: 0, comments: 0, saves: 0, shares: 0 },
      viewer: viewerInteractions.get(row.id) ?? { liked: false, saved: false },
    };
  });
}
