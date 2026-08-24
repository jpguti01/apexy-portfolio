// src/lib/marketplace/insights.ts
import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export type InsightsRange = '7d' | '30d' | '90d' | 'all';

export interface PostInsights {
  views_total: number;
  views_unique: number;
  views_anon: number;
  views_logged: number;
  appointments_attributed: number;
  appointments_confirmed: number;
  conversion_rate: number; // 0..1
  trend_7d: 'up' | 'flat' | 'down';
}

export interface DoctorFunnel {
  profile_views: number;
  post_views: number;
  bookings_initiated: number;
  bookings_confirmed: number;
  drop_off_pct: {
    profile_to_post: number;
    post_to_booking: number;
    booking_to_confirmed: number;
  };
}

function rangeToDate(range: InsightsRange): string | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return new Date(Date.now() - days * 86400_000).toISOString();
}

export async function getPostInsights(
  supabase: SupabaseClient,
  postKind: string,
  postId: string,
  range: InsightsRange = '30d',
): Promise<PostInsights> {
  const since = rangeToDate(range);

  let query = supabase
    .from('marketplace_post_views')
    .select('viewer_session, viewer_profile, viewed_at')
    .eq('content_kind', postKind)
    .eq('content_id', postId);

  if (since) query = query.gte('viewed_at', since);

  const { data: views } = await query;
  const rows = views ?? [];

  const totalViews = rows.length;
  const uniqueSessions = new Set(rows.map((r) => r.viewer_session));
  const viewsUnique = uniqueSessions.size;
  const viewsLogged = rows.filter((r) => r.viewer_profile != null).length;
  const viewsAnon = totalViews - viewsLogged;

  // Atribuídos: appointments com attributed_content_id = postId
  let apptQuery = supabase
    .from('appointments')
    .select('id, status')
    .eq('attributed_content_id', postId);

  if (since) apptQuery = apptQuery.gte('created_at', since);

  const { data: appts } = await apptQuery;
  const apptRows = appts ?? [];
  const appointmentsAttributed = apptRows.length;
  const appointmentsConfirmed = apptRows.filter((a) => a.status === 'confirmed').length;

  const conversionRate = viewsUnique > 0 ? appointmentsConfirmed / viewsUnique : 0;

  // Tendência 7d: comparar últimos 7d com 7-14d anterior
  const trend = await computeTrend7d(supabase, postKind, postId);

  return {
    views_total: totalViews,
    views_unique: viewsUnique,
    views_anon: viewsAnon,
    views_logged: viewsLogged,
    appointments_attributed: appointmentsAttributed,
    appointments_confirmed: appointmentsConfirmed,
    conversion_rate: conversionRate,
    trend_7d: trend,
  };
}

async function computeTrend7d(
  supabase: SupabaseClient,
  postKind: string,
  postId: string,
): Promise<'up' | 'flat' | 'down'> {
  const now = Date.now();
  const d7 = new Date(now - 7 * 86400_000).toISOString();
  const d14 = new Date(now - 14 * 86400_000).toISOString();

  const [{ data: cur }, { data: prev }] = await Promise.all([
    supabase
      .from('marketplace_post_views')
      .select('viewer_session', { count: 'exact', head: true })
      .eq('content_kind', postKind)
      .eq('content_id', postId)
      .gte('viewed_at', d7),
    supabase
      .from('marketplace_post_views')
      .select('viewer_session', { count: 'exact', head: true })
      .eq('content_kind', postKind)
      .eq('content_id', postId)
      .gte('viewed_at', d14)
      .lt('viewed_at', d7),
  ]);

  const cn = (cur as unknown as { count: number } | null)?.count ?? 0;
  const pn = (prev as unknown as { count: number } | null)?.count ?? 0;

  if (cn === pn) return 'flat';
  if (pn === 0) return cn > 0 ? 'up' : 'flat';
  const ratio = cn / pn;
  if (ratio > 1.1) return 'up';
  if (ratio < 0.9) return 'down';
  return 'flat';
}

export async function getDoctorFunnel(
  supabase: SupabaseClient,
  doctorId: string,
  range: InsightsRange = '30d',
): Promise<DoctorFunnel> {
  const since = rangeToDate(range);

  // Profile views (kind='profile')
  let pvQuery = supabase
    .from('marketplace_post_views')
    .select('viewer_session', { count: 'exact', head: true })
    .eq('doctor_id', doctorId)
    .eq('content_kind', 'profile');
  if (since) pvQuery = pvQuery.gte('viewed_at', since);

  // Post views (kind!='profile')
  let postQuery = supabase
    .from('marketplace_post_views')
    .select('viewer_session', { count: 'exact', head: true })
    .eq('doctor_id', doctorId)
    .neq('content_kind', 'profile');
  if (since) postQuery = postQuery.gte('viewed_at', since);

  // Bookings (initiated + confirmed) — usa appointments
  let bookQuery = supabase
    .from('appointments')
    .select('id, status')
    .eq('doctor_id', doctorId);
  if (since) bookQuery = bookQuery.gte('created_at', since);

  const [pv, post, book] = await Promise.all([pvQuery, postQuery, bookQuery]);

  const profileViews = (pv as unknown as { count: number } | null)?.count ?? 0;
  const postViews = (post as unknown as { count: number } | null)?.count ?? 0;
  const bookRows = book.data ?? [];
  const bookingsInitiated = bookRows.length;
  const bookingsConfirmed = bookRows.filter((b) => b.status === 'confirmed').length;

  const dropPct = (from: number, to: number): number =>
    from > 0 ? Math.round(((from - to) / from) * 100) : 0;

  return {
    profile_views: profileViews,
    post_views: postViews,
    bookings_initiated: bookingsInitiated,
    bookings_confirmed: bookingsConfirmed,
    drop_off_pct: {
      profile_to_post: dropPct(profileViews, postViews),
      post_to_booking: dropPct(postViews, bookingsInitiated),
      booking_to_confirmed: dropPct(bookingsInitiated, bookingsConfirmed),
    },
  };
}
