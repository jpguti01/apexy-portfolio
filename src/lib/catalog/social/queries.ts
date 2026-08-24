import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

/**
 * Catálogo Fase 2 — social queries (read side).
 *
 * Mirrors the conventions established in `src/lib/catalog/queries.ts` (Fase 1):
 *  - First parameter is always `sb: SupabaseClient<Database>` for testability;
 *    callers wire up server vs anon clients themselves.
 *  - Cursor pagination uses an ISO timestamp column (not numeric offsets) so
 *    paging stays stable when rows are inserted between requests.
 *  - Joins use Supabase `select(...)` nested syntax to keep the query a single
 *    roundtrip; when that's not possible (e.g. resolving `creator_id ∈ {...}`),
 *    we do at most one cheap auxiliary lookup before the main fetch.
 *
 * Hidden-comment visibility: matches the Task 3 RLS policy exposure surface.
 * `hidden_at IS NOT NULL` rows are returned ONLY when the viewer is either the
 * comment author or the creator of the parent `content_items` row. Anonymous
 * viewers and unrelated readers see them as if they didn't exist. The
 * server-side check here is *defence in depth* — RLS already enforces it on
 * the database — but it lets us issue a single tighter query and avoids
 * leaking row counts via observed pagination gaps.
 */

type DB = SupabaseClient<Database>;

// ---------- Public types ----------

export interface CommentWithAuthor {
  id: string;
  body: string;
  hidden_at: string | null;
  created_at: string;
  parent_comment_id: string | null;
  author: {
    profile_id: string;
    handle: string | null;
    name: string;
    avatar_url: string | null;
  };
}

export interface ContentItemSummary {
  id: string;
  slug: string;
  title: string;
  cover_url: string | null;
  kind: string;
  published_at: string;
}

export interface CreatorProfileWithStats {
  profile_id: string;
  handle: string;
  bio: string | null;
  rank: string | null;
  followers_count: number;
  following_count: number;
  name: string;
  avatar_url: string | null;
  recent_publications: ContentItemSummary[];
}

export interface FollowerProfile {
  profile_id: string;
  handle: string | null;
  name: string;
  avatar_url: string | null;
  followed_at: string;
}

// ---------- Args ----------

export interface ListCommentsArgs {
  content_id: string;
  viewer_profile_id?: string | null;
  limit?: number;
  before_created_at?: string;
}

export interface ListFollowingFeedArgs {
  follower_profile_id: string;
  limit?: number;
  before_published_at?: string;
}

export interface ListFollowersArgs {
  followee_profile_id: string;
  limit?: number;
  before_created_at?: string;
}

export interface ListFollowingArgs {
  follower_profile_id: string;
  limit?: number;
  before_created_at?: string;
}

// ---------- Constants ----------

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const RECENT_PUBLICATIONS_LIMIT = 30;

/**
 * Normalise a caller-supplied limit:
 *  - undefined / 0 / negative → DEFAULT_LIMIT (20)
 *  - > MAX_LIMIT → clamped to MAX_LIMIT (100)
 * Clamping (instead of throwing) keeps the API forgiving for client-driven
 * pagination knobs while protecting Postgres from runaway scans.
 */
function clampLimit(limit: number | undefined): number {
  if (!limit || limit <= 0) return DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) return MAX_LIMIT;
  return Math.floor(limit);
}

// ---------- Raw row helpers ----------

interface RawCommentRow {
  id: string;
  body: string;
  hidden_at: string | null;
  created_at: string;
  parent_comment_id: string | null;
  profile_id: string;
  author_profile:
    | {
        id: string;
        name: string;
        avatar_url: string | null;
        creator_profile:
          | { handle: string }
          | Array<{ handle: string }>
          | null;
      }
    | Array<{
        id: string;
        name: string;
        avatar_url: string | null;
        creator_profile:
          | { handle: string }
          | Array<{ handle: string }>
          | null;
      }>
    | null;
}

function pickOne<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function rowToComment(row: RawCommentRow): CommentWithAuthor {
  const profile = pickOne(row.author_profile);
  const creator = pickOne(profile?.creator_profile ?? null);
  return {
    id: row.id,
    body: row.body,
    hidden_at: row.hidden_at,
    created_at: row.created_at,
    parent_comment_id: row.parent_comment_id,
    author: {
      profile_id: row.profile_id,
      handle: creator?.handle ?? null,
      name: profile?.name ?? '',
      avatar_url: profile?.avatar_url ?? null,
    },
  };
}

// ---------- Queries ----------

/**
 * List comments for a `content_items` row, newest first.
 *
 * Hidden visibility:
 *  - Anonymous viewer (`viewer_profile_id` null/undefined): only `hidden_at IS NULL`.
 *  - Authenticated viewer: rows where `hidden_at IS NULL` OR `profile_id = viewer`
 *    OR viewer is the creator of the parent `content_items`.
 *
 * Implementation: when the viewer is the content's creator we skip the hidden
 * filter entirely (they get to moderate, so they see all replies). For other
 * authenticated viewers we use a single `.or('hidden_at.is.null,profile_id.eq.<viewer>')`
 * so the query stays a single roundtrip.
 */
export async function listCommentsByContent(
  sb: DB,
  args: ListCommentsArgs
): Promise<{ comments: CommentWithAuthor[]; next_cursor: string | null }> {
  const limit = clampLimit(args.limit);
  const viewerId = args.viewer_profile_id ?? null;

  // Resolve "is viewer the creator of this content" in one tiny lookup so the
  // main comments query can decide whether to apply the hidden filter.
  let viewerIsContentCreator = false;
  if (viewerId) {
    const { data: contentRow, error: contentErr } = await sb
      .from('content_items')
      .select('creator_id')
      .eq('id', args.content_id)
      .maybeSingle();
    if (contentErr) throw contentErr;
    if (contentRow && contentRow.creator_id === viewerId) {
      viewerIsContentCreator = true;
    }
  }

  let q = sb
    .from('content_comments')
    .select(
      `
      id, body, hidden_at, created_at, parent_comment_id, profile_id,
      author_profile:profiles!content_comments_profile_id_fkey(
        id, name, avatar_url,
        creator_profile:creator_profiles!creator_profiles_profile_id_fkey(handle)
      )
    `
    )
    .eq('content_id', args.content_id)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (args.before_created_at) {
    q = q.lt('created_at', args.before_created_at);
  }

  if (!viewerIsContentCreator) {
    if (viewerId) {
      // Author of the comment OR not hidden.
      q = q.or(`hidden_at.is.null,profile_id.eq.${viewerId}`);
    } else {
      q = q.is('hidden_at', null);
    }
  }

  const { data, error } = await q;
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawCommentRow[];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const comments = sliced.map(rowToComment);
  const next_cursor =
    hasMore && sliced.length ? sliced[sliced.length - 1].created_at : null;
  return { comments, next_cursor };
}

interface RawContentItemSummaryRow {
  id: string;
  slug: string;
  title: string;
  cover_url: string | null;
  kind: string;
  published_at: string | null;
}

function rowToSummary(row: RawContentItemSummaryRow): ContentItemSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    cover_url: row.cover_url,
    kind: row.kind,
    // `published_at` is always non-null at this point because we filter on
    // `status = 'published'` upstream; coerce so the public type stays clean.
    published_at: row.published_at ?? '',
  };
}

/**
 * Feed of published content items from creators the viewer follows, newest first.
 *
 * Two-step roundtrip (kept O(1) queries instead of N+1):
 *  1. Resolve followee profile IDs from `creator_follows`.
 *  2. `.in('creator_id', ids)` on `content_items` filtered to `published`.
 * Returns immediately if the viewer follows no one — saves a wasted SELECT.
 */
export async function listFollowingFeed(
  sb: DB,
  args: ListFollowingFeedArgs
): Promise<{ items: ContentItemSummary[]; next_cursor: string | null }> {
  const limit = clampLimit(args.limit);

  const { data: followsData, error: followsErr } = await sb
    .from('creator_follows')
    .select('followee_profile_id')
    .eq('follower_profile_id', args.follower_profile_id);
  if (followsErr) throw followsErr;

  const followeeIds = (followsData ?? []).map((r) => r.followee_profile_id);
  if (followeeIds.length === 0) {
    return { items: [], next_cursor: null };
  }

  let q = sb
    .from('content_items')
    .select('id, slug, title, cover_url, kind, published_at')
    .in('creator_id', followeeIds)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(limit + 1);

  if (args.before_published_at) {
    q = q.lt('published_at', args.before_published_at);
  }

  const { data, error } = await q;
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawContentItemSummaryRow[];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const items = sliced.map(rowToSummary);
  const next_cursor =
    hasMore && sliced.length
      ? sliced[sliced.length - 1].published_at ?? null
      : null;
  return { items, next_cursor };
}

interface RawCreatorWithProfile {
  profile_id: string;
  handle: string;
  bio: string | null;
  rank: string | null;
  followers_count: number;
  following_count: number;
  profile:
    | { name: string; avatar_url: string | null }
    | Array<{ name: string; avatar_url: string | null }>
    | null;
}

/**
 * Fetch a creator's public profile by handle, with denormalised counters and
 * the 30 most recent published items for the profile page hero/grid.
 *
 * Returns `null` (not an error) for unknown handles so callers can branch
 * straight into `notFound()` without try/catch noise.
 */
export async function getCreatorByHandle(
  sb: DB,
  handle: string
): Promise<CreatorProfileWithStats | null> {
  const { data, error } = await sb
    .from('creator_profiles')
    .select(
      `
      profile_id, handle, bio, rank, followers_count, following_count,
      profile:profiles!creator_profiles_profile_id_fkey(name, avatar_url)
    `
    )
    .eq('handle', handle)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as RawCreatorWithProfile;
  const profile = pickOne(row.profile);

  const { data: pubsData, error: pubsErr } = await sb
    .from('content_items')
    .select('id, slug, title, cover_url, kind, published_at')
    .eq('creator_id', row.profile_id)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(RECENT_PUBLICATIONS_LIMIT);
  if (pubsErr) throw pubsErr;

  const recent_publications = ((pubsData ?? []) as unknown as RawContentItemSummaryRow[])
    .map(rowToSummary);

  return {
    profile_id: row.profile_id,
    handle: row.handle,
    bio: row.bio,
    rank: row.rank,
    followers_count: row.followers_count,
    following_count: row.following_count,
    name: profile?.name ?? '',
    avatar_url: profile?.avatar_url ?? null,
    recent_publications,
  };
}

interface RawFollowEdgeRow {
  follower_profile_id: string;
  followee_profile_id: string;
  created_at: string;
  follower:
    | RawFollowSideProfile
    | RawFollowSideProfile[]
    | null;
  followee:
    | RawFollowSideProfile
    | RawFollowSideProfile[]
    | null;
}

interface RawFollowSideProfile {
  id: string;
  name: string;
  avatar_url: string | null;
  creator_profile:
    | { handle: string }
    | Array<{ handle: string }>
    | null;
}

function edgeToFollower(row: RawFollowEdgeRow): FollowerProfile {
  const profile = pickOne(row.follower);
  const creator = pickOne(profile?.creator_profile ?? null);
  return {
    profile_id: row.follower_profile_id,
    handle: creator?.handle ?? null,
    name: profile?.name ?? '',
    avatar_url: profile?.avatar_url ?? null,
    followed_at: row.created_at,
  };
}

function edgeToFollowee(row: RawFollowEdgeRow): FollowerProfile {
  const profile = pickOne(row.followee);
  const creator = pickOne(profile?.creator_profile ?? null);
  return {
    profile_id: row.followee_profile_id,
    handle: creator?.handle ?? null,
    name: profile?.name ?? '',
    avatar_url: profile?.avatar_url ?? null,
    followed_at: row.created_at,
  };
}

/**
 * Profiles following a given creator, newest first. Cursor by `created_at`.
 *
 * Joins `creator_follows → profiles → creator_profiles(handle)` in a single
 * select. Profiles without a `creator_profiles` row (regular patients/doctors)
 * still appear, just with `handle: null`.
 */
export async function listFollowers(
  sb: DB,
  args: ListFollowersArgs
): Promise<{ followers: FollowerProfile[]; next_cursor: string | null }> {
  const limit = clampLimit(args.limit);

  let q = sb
    .from('creator_follows')
    .select(
      `
      follower_profile_id, followee_profile_id, created_at,
      follower:profiles!creator_follows_follower_profile_id_fkey(
        id, name, avatar_url,
        creator_profile:creator_profiles!creator_profiles_profile_id_fkey(handle)
      )
    `
    )
    .eq('followee_profile_id', args.followee_profile_id)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (args.before_created_at) {
    q = q.lt('created_at', args.before_created_at);
  }

  const { data, error } = await q;
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawFollowEdgeRow[];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const followers = sliced.map(edgeToFollower);
  const next_cursor =
    hasMore && sliced.length ? sliced[sliced.length - 1].created_at : null;
  return { followers, next_cursor };
}

/**
 * Profiles a given viewer is following, newest first. Symmetric to
 * `listFollowers`, just from the other side of the edge.
 */
export async function listFollowing(
  sb: DB,
  args: ListFollowingArgs
): Promise<{ following: FollowerProfile[]; next_cursor: string | null }> {
  const limit = clampLimit(args.limit);

  let q = sb
    .from('creator_follows')
    .select(
      `
      follower_profile_id, followee_profile_id, created_at,
      followee:profiles!creator_follows_followee_profile_id_fkey(
        id, name, avatar_url,
        creator_profile:creator_profiles!creator_profiles_profile_id_fkey(handle)
      )
    `
    )
    .eq('follower_profile_id', args.follower_profile_id)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (args.before_created_at) {
    q = q.lt('created_at', args.before_created_at);
  }

  const { data, error } = await q;
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawFollowEdgeRow[];
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const following = sliced.map(edgeToFollowee);
  const next_cursor =
    hasMore && sliced.length ? sliced[sliced.length - 1].created_at : null;
  return { following, next_cursor };
}
