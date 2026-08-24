// Apex IA Recommender — sugere tutoriais relevantes pro user baseado em:
// - audience (patient vs doctor)
// - tier (free/pro/master gate)
// - assigned_doctor_id (boost "from your specialist")
// - watch history (não sugere já completados)
// - is_essential (boost)
// - embeddings (semantic match opcional)
//
// Heurística leve (sem RPC pgvector — usa só scoring em SQL):
//   score = baseline 1.0
//     + 0.5 se essential
//     + 0.8 se from your specialist (doctor_id == assigned_doctor_id)
//     + 0.3 se quick_tip (rapidinho — mais provável de assistir)
//   - completed: descarta
//   - in_progress (50-79% watched): topo da lista

import type { SupabaseClient } from '@supabase/supabase-js';
import { untyped } from '@/lib/supabase/untyped';
import { userHasRequiredTier, resolveCurrentUserTier } from './ownership';

export type RecommendedTutorial = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  kind: 'long_form' | 'quick_tip';
  audience: string;
  duration_sec: number;
  thumbnail_path: string | null;
  bunny_thumbnail_url: string | null;
  doctor_id: string | null;
  required_tier: 'free' | 'pro' | 'master';
  is_essential: boolean;
  is_from_specialist: boolean;
  resume_pct: number; // 0-100 (0 se nunca assistiu)
  resume_position_sec: number;
  reason: 'continue' | 'from_specialist' | 'essential' | 'discover';
  score: number;
};

type Args = {
  supabase: SupabaseClient;
  profileId: string;
  role: 'patient' | 'doctor' | 'admin';
  audience: 'patient' | 'doctor';
  assignedDoctorId?: string | null;
  routeMatch?: string | null;
  limit?: number;
};

export async function recommendTutorials(args: Args): Promise<RecommendedTutorial[]> {
  const sbAny = untyped(args.supabase);
  const userTier = await resolveCurrentUserTier(args.supabase, args.profileId, args.role);
  const limit = args.limit ?? 20;

  // 1. Fetch published, non-archived, matching audience
  let q = sbAny
    .from('tutorials')
    .select('id, slug, title, description, kind, audience, duration_sec, thumbnail_path, bunny_thumbnail_url, doctor_id, required_tier, is_essential, route_match, published_at, archived_at')
    .not('published_at', 'is', null)
    .is('archived_at', null)
    .in('audience', [args.audience, 'both']);

  if (args.routeMatch) {
    // PostgREST array contains
    q = q.contains('route_match', [args.routeMatch]);
  }

  const { data: tutorials } = await q.limit(100); // pre-filter, score in-memory

  type Row = Omit<RecommendedTutorial, 'is_from_specialist' | 'resume_pct' | 'resume_position_sec' | 'reason' | 'score'> & {
    route_match: string[];
  };
  const rows = (tutorials as Row[] | null) ?? [];
  if (rows.length === 0) return [];

  // 2. Fetch user's view rows pra esses tutoriais
  const ids = rows.map((r) => r.id);
  const { data: views } = await sbAny
    .from('tutorial_views')
    .select('tutorial_id, max_pct_watched, completed_at, last_position_sec')
    .eq('user_profile_id', args.profileId)
    .in('tutorial_id', ids);
  const viewMap = new Map<string, { pct: number; positionSec: number; completed: boolean }>();
  for (const v of (views as { tutorial_id: string; max_pct_watched: number; completed_at: string | null; last_position_sec: number | null }[] | null) ?? []) {
    viewMap.set(v.tutorial_id, {
      pct: v.max_pct_watched,
      positionSec: v.last_position_sec ?? 0,
      completed: !!v.completed_at,
    });
  }

  // 3. Score + filter
  const scored: RecommendedTutorial[] = [];
  for (const r of rows) {
    // Tier gate
    if (!userHasRequiredTier(userTier, r.required_tier)) continue;

    const view = viewMap.get(r.id);
    if (view?.completed) continue; // não sugere completados

    const isFromSpecialist = !!(args.assignedDoctorId && r.doctor_id === args.assignedDoctorId);
    let score = 1.0;
    let reason: RecommendedTutorial['reason'] = 'discover';

    // Continue watching (50%+ assistido mas não completo)
    if (view && view.pct >= 50) {
      score += 3.0; // topo
      reason = 'continue';
    } else if (isFromSpecialist) {
      score += 0.8;
      reason = 'from_specialist';
    } else if (r.is_essential) {
      score += 0.5;
      reason = 'essential';
    }

    if (r.kind === 'quick_tip') score += 0.3;
    if (r.is_essential) score += 0.3;

    scored.push({
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description,
      kind: r.kind,
      audience: r.audience,
      duration_sec: r.duration_sec,
      thumbnail_path: r.thumbnail_path,
      bunny_thumbnail_url: r.bunny_thumbnail_url,
      doctor_id: r.doctor_id,
      required_tier: r.required_tier,
      is_essential: r.is_essential,
      is_from_specialist: isFromSpecialist,
      resume_pct: view?.pct ?? 0,
      resume_position_sec: view?.positionSec ?? 0,
      reason,
      score,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
