import type { SupabaseClient } from '@supabase/supabase-js';

export const TUTORIALS_BUCKET = 'tutorials';
export const TUTORIAL_THUMBS_BUCKET = 'tutorial-thumbnails';

export const VIDEO_SIGNED_URL_TTL_SEC = 60 * 60; // 1h — vídeo pode demorar pra carregar em mobile
export const UPLOAD_SIGNED_URL_TTL_SEC = 60 * 30; // 30 min pra dropzone

export function buildVideoPath(tutorialId: string, ext = 'mp4'): string {
  return `${tutorialId}/video.${ext}`;
}

export function buildThumbnailPath(tutorialId: string, ext = 'jpg'): string {
  return `${tutorialId}/thumb.${ext}`;
}

export function getThumbnailPublicUrl(supabaseUrl: string, path: string): string {
  // bucket é público — URL direta sem signing
  return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${TUTORIAL_THUMBS_BUCKET}/${path}`;
}

type StorageSb = {
  storage: {
    from: (bucket: string) => {
      createSignedUrl: (path: string, expiresIn: number) => Promise<{ data: { signedUrl: string } | null; error: unknown }>;
      createSignedUploadUrl: (path: string) => Promise<{ data: { signedUrl: string; token: string; path: string } | null; error: unknown }>;
      remove: (paths: string[]) => Promise<{ data: unknown; error: unknown }>;
    };
  };
};

export async function createVideoReadUrl(
  supabase: SupabaseClient,
  videoPath: string,
  ttlSec: number = VIDEO_SIGNED_URL_TTL_SEC
): Promise<{ url: string; expiresAt: string } | { error: string }> {
  const sb = supabase as unknown as StorageSb;
  const { data, error } = await sb.storage.from(TUTORIALS_BUCKET).createSignedUrl(videoPath, ttlSec);
  if (error || !data?.signedUrl) {
    return { error: error instanceof Error ? error.message : 'failed to sign video URL' };
  }
  return { url: data.signedUrl, expiresAt: new Date(Date.now() + ttlSec * 1000).toISOString() };
}

export async function createVideoUploadUrl(
  supabase: SupabaseClient,
  tutorialId: string,
  ext = 'mp4'
): Promise<{ url: string; token: string; path: string } | { error: string }> {
  const path = buildVideoPath(tutorialId, ext);
  const sb = supabase as unknown as StorageSb;
  const { data, error } = await sb.storage.from(TUTORIALS_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    return { error: error instanceof Error ? error.message : 'failed to create upload URL' };
  }
  return { url: data.signedUrl, token: data.token, path: data.path };
}

export async function createThumbnailUploadUrl(
  supabase: SupabaseClient,
  tutorialId: string,
  ext = 'jpg'
): Promise<{ url: string; token: string; path: string } | { error: string }> {
  const path = buildThumbnailPath(tutorialId, ext);
  const sb = supabase as unknown as StorageSb;
  const { data, error } = await sb.storage.from(TUTORIAL_THUMBS_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    return { error: error instanceof Error ? error.message : 'failed to create thumb upload URL' };
  }
  return { url: data.signedUrl, token: data.token, path: data.path };
}

export async function deleteTutorialAssets(
  supabase: SupabaseClient,
  videoPath: string | null,
  thumbnailPath: string | null
): Promise<void> {
  const sb = supabase as unknown as StorageSb;
  if (videoPath) await sb.storage.from(TUTORIALS_BUCKET).remove([videoPath]);
  if (thumbnailPath) await sb.storage.from(TUTORIAL_THUMBS_BUCKET).remove([thumbnailPath]);
}
