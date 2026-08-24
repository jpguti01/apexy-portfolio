import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface TodayAddition {
  id: string;
  contentId: string;
  kind: 'recipe' | 'workout';
  title: string;
  creatorHandle: string | null;
}

type AnyClient = SupabaseClient<Database> | SupabaseClient;

type RawRow = {
  id: string;
  content_id: string;
  content_items:
    | { kind: string; title: string; creator_profiles: { handle: string } | Array<{ handle: string }> | null }
    | Array<{ kind: string; title: string; creator_profiles: { handle: string } | Array<{ handle: string }> | null }>;
};

export async function getTodayAdditions(
  sb: AnyClient,
  patientId: string
): Promise<TodayAddition[]> {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();

  const client = sb as SupabaseClient;
  const { data, error } = await client
    .from('daily_checkin_additions')
    .select('id, content_id, content_items!inner(kind, title, creator_profiles(handle))')
    .eq('patient_id', patientId)
    .gte('created_at', start)
    .lt('created_at', end)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return (data as RawRow[]).map((r) => {
    const item = Array.isArray(r.content_items) ? r.content_items[0] : r.content_items;
    const creator = Array.isArray(item.creator_profiles)
      ? item.creator_profiles[0]
      : item.creator_profiles;
    return {
      id: r.id,
      contentId: r.content_id,
      kind: item.kind as 'recipe' | 'workout',
      title: item.title,
      creatorHandle: creator?.handle ?? null,
    };
  });
}
