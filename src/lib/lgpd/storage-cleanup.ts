import type { SupabaseClient } from '@supabase/supabase-js';
import { untyped } from '@/lib/supabase/untyped';

type CleanupResult = { removed: number; errors: string[] };

function isMissingBucket(error: unknown): boolean {
  const value = error as { statusCode?: string | number; message?: string } | null;
  return value?.statusCode === 404 || value?.statusCode === '404' ||
    value?.message?.toLowerCase().includes('bucket not found') === true;
}

export async function removeStoragePrefix(
  supabase: SupabaseClient,
  bucket: string,
  prefix: string,
): Promise<CleanupResult> {
  let removed = 0;
  const errors: string[] = [];

  for (;;) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit: 100,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    });
    if (error) {
      if (!isMissingBucket(error)) errors.push(`${bucket}/${prefix}: ${error.message}`);
      break;
    }

    const paths = (data ?? [])
      .filter((entry) => entry.id != null)
      .map((entry) => `${prefix}/${entry.name}`);
    if (paths.length === 0) break;

    const { error: removeError } = await supabase.storage.from(bucket).remove(paths);
    if (removeError) {
      errors.push(`${bucket}/${prefix}: ${removeError.message}`);
      break;
    }
    removed += paths.length;
    if (paths.length < 100) break;
  }

  return { removed, errors };
}

async function removeExactPaths(
  supabase: SupabaseClient,
  bucket: string,
  paths: string[],
): Promise<CleanupResult> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return { removed: 0, errors: [] };
  const { error } = await supabase.storage.from(bucket).remove(unique);
  if (error && !isMissingBucket(error)) return { removed: 0, errors: [`${bucket}: ${error.message}`] };
  return { removed: error ? 0 : unique.length, errors: [] };
}

export async function deletePublicIdentityAssets(
  supabase: SupabaseClient,
  userId: string,
): Promise<CleanupResult> {
  const buckets = ['avatars', 'blog-images', 'portfolio-images', 'review-images'];
  const results = await Promise.all(buckets.map((bucket) => removeStoragePrefix(supabase, bucket, userId)));
  return results.reduce(
    (summary, result) => ({ removed: summary.removed + result.removed, errors: [...summary.errors, ...result.errors] }),
    { removed: 0, errors: [] } as CleanupResult,
  );
}

export async function deleteAllAccountStorage(
  supabase: SupabaseClient,
  owner: { userId: string; patientId: string | null; doctorId: string | null },
): Promise<CleanupResult> {
  const operations: Array<Promise<CleanupResult>> = [deletePublicIdentityAssets(supabase, owner.userId)];

  if (owner.patientId) {
    for (const bucket of ['body-photos', 'meal-photos', 'workout-photos']) {
      operations.push(removeStoragePrefix(supabase, bucket, owner.patientId));
    }
  }
  if (owner.doctorId) {
    for (const bucket of ['doctor-photos', 'recipe-photos']) {
      operations.push(removeStoragePrefix(supabase, bucket, owner.doctorId));
    }

    const db = untyped(supabase);
    const [{ data: tutorials }, { data: approvals }] = await Promise.all([
      db.from('tutorials').select('video_path,thumbnail_path').eq('doctor_id', owner.doctorId),
      db.from('agent_approvals').select('id').eq('doctor_id', owner.doctorId),
    ]);
    const tutorialRows = (tutorials ?? []) as Array<{ video_path?: string | null; thumbnail_path?: string | null }>;
    operations.push(removeExactPaths(supabase, 'tutorials', tutorialRows.flatMap((row) => row.video_path ? [row.video_path] : [])));
    operations.push(removeExactPaths(supabase, 'tutorial-thumbnails', tutorialRows.flatMap((row) => row.thumbnail_path ? [row.thumbnail_path] : [])));
    operations.push(removeExactPaths(
      supabase,
      'agent-plan-drafts',
      ((approvals ?? []) as Array<{ id: string }>).map((row) => `${row.id}.pdf`),
    ));
  }

  const results = await Promise.all(operations);
  return results.reduce(
    (summary, result) => ({ removed: summary.removed + result.removed, errors: [...summary.errors, ...result.errors] }),
    { removed: 0, errors: [] } as CleanupResult,
  );
}
