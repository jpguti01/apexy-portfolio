import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { maybeGrantFounderPioneerBadge } from '@/lib/catalog/pioneer';

type DB = SupabaseClient<Database>;

export interface VideoDetails {
  content_id: string;
  storage_path: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  file_size_bytes: number | null;
  width_px: number | null;
  height_px: number | null;
}

export interface SignedUploadUrl {
  signedUrl: string;
  token: string;
  path: string;
}

/**
 * Cria signed URL pra upload direto do client → Supabase Storage.
 * Path pattern: {doctor_id}/{uuid}.mp4
 */
export async function createVideoUploadUrl(
  supabase: DB,
  doctorId: string,
  filename: string,
): Promise<SignedUploadUrl> {
  // Sanitiza filename
  const ext = filename.match(/\.(mp4|webm|mov)$/i)?.[1]?.toLowerCase() ?? 'mp4';
  const uuid = crypto.randomUUID();
  const path = `${doctorId}/${uuid}.${ext}`;

  const { data, error } = await supabase.storage
    .from('lesson-videos')
    .createSignedUploadUrl(path);

  if (error) throw new Error(`signed_url_failed: ${error.message}`);
  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path,
  };
}

export interface RegisterVideoInput {
  kind: 'lesson' | 'short';
  title: string;
  description: string | null;
  cover_url: string | null;
  storage_path: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  file_size_bytes: number | null;
  width_px: number | null;
  height_px: number | null;
  tag_slugs: string[];
}

function normalizeTagSlug(raw: string): string | null {
  const slug = raw
    .trim()
    .replace(/^#/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug.length >= 2 ? slug : null;
}

function labelFromSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Registra o vídeo já uploadado.
 * Cria content_items + content_video_details.
 * Faixa forçada pra 'expert' quando creator é doctor (server-side check externo).
 */
export async function registerVideo(
  supabase: DB,
  creatorProfileId: string,
  input: RegisterVideoInput,
  opts: { faixa?: 'community' | 'expert' } = {},
): Promise<{ id: string; slug: string; pioneerBadge?: { granted: boolean; remaining: number } }> {
  // Slug — derivado do título
  const slug = `${input.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)}-${crypto.randomUUID().slice(0, 8)}`;

  const { data: item, error: itemErr } = await supabase
    .from('content_items')
    .insert({
      creator_id: creatorProfileId,
      kind: input.kind,
      title: input.title,
      slug,
      description: input.description,
      cover_url: input.cover_url ?? input.thumbnail_url,
      faixa: opts.faixa ?? 'expert',
      status: 'published',
      published_at: new Date().toISOString(),
      duration_s: input.duration_seconds,
    })
    .select('id, slug')
    .single();

  if (itemErr || !item) {
    throw new Error(`item_insert_failed: ${itemErr?.message ?? 'no_data'}`);
  }

  const { error: detailErr } = await supabase
    .from('content_video_details')
    .insert({
      content_id: item.id,
      storage_path: input.storage_path,
      thumbnail_url: input.thumbnail_url,
      duration_seconds: input.duration_seconds,
      file_size_bytes: input.file_size_bytes,
      width_px: input.width_px,
      height_px: input.height_px,
    });

  if (detailErr) {
    // Compensação: deleta o content_items (cascade NÃO pega o reverso)
    await supabase.from('content_items').delete().eq('id', item.id);
    throw new Error(`detail_insert_failed: ${detailErr.message}`);
  }

  // Tags (reusa pattern existente — JOIN content_item_tags + content_tags)
  const tagSlugs = Array.from(
    new Set(input.tag_slugs.map(normalizeTagSlug).filter((slug): slug is string => Boolean(slug))),
  ).slice(0, 8);
  if (tagSlugs.length > 0) {
    await supabase
      .from('content_tags')
      .upsert(
        tagSlugs.map((slug) => ({
          slug,
          label: labelFromSlug(slug),
          kind_scope: ['lesson', 'short'],
        })),
        { onConflict: 'slug', ignoreDuplicates: true },
      );

    const { data: tags } = await supabase
      .from('content_tags')
      .select('id, slug')
      .in('slug', tagSlugs);
    const tagIds = (tags ?? []).map((t) => t.id);
    if (tagIds.length > 0) {
      await supabase
        .from('content_item_tags')
        .insert(tagIds.map((tag_id) => ({ content_id: item.id, tag_id })));
    }
  }

  let pioneerBadge: { granted: boolean; remaining: number } | undefined;
  try {
    const grant = await maybeGrantFounderPioneerBadge(supabase, creatorProfileId);
    if (grant.granted) {
      pioneerBadge = { granted: true, remaining: grant.remainingAfter };
    }
  } catch (err) {
    console.warn('[marketplace/registerVideo] pioneer badge failed', err);
  }

  return { id: item.id, slug: item.slug, pioneerBadge };
}

export async function getVideoDetails(
  supabase: DB,
  contentId: string,
): Promise<VideoDetails | null> {
  const { data } = await supabase
    .from('content_video_details')
    .select('content_id, storage_path, thumbnail_url, duration_seconds, file_size_bytes, width_px, height_px')
    .eq('content_id', contentId)
    .maybeSingle();
  return (data ?? null) as VideoDetails | null;
}

export function getPublicVideoUrl(supabase: DB, storagePath: string): string {
  const { data } = supabase.storage.from('lesson-videos').getPublicUrl(storagePath);
  return data.publicUrl;
}
